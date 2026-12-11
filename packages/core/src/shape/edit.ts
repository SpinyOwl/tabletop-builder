import type { CustomShape, ShapePoint, ShapePointType } from "../model/shape";
import type { Template } from "../model/template";
import type { Point } from "../path/types";
import { customShapeBounds } from "./convert";

/** A point of a custom shape: contour index and point index in it. */
export interface PointRef {
  contour: number;
  index: number;
}

export type HandleSide = "in" | "out";

interface Box {
  width: number;
  height: number;
}

const ON_AXIS_MM = 1e-6;
const HANDLE_SHARE = 1 / 3;

const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });

/** Rounds a point to the snap step (no snapping when the step is 0). */
export function snapPoint(p: Point, step: number): Point {
  if (step <= 0) return p;
  return { x: Math.round(p.x / step) * step, y: Math.round(p.y / step) * step };
}

const isIndex = (n: number) => Number.isInteger(n) && n >= 0;

/** The point a reference names; indices that are not array positions name none. */
function pointAt(shape: CustomShape, ref: PointRef): ShapePoint | undefined {
  if (!isIndex(ref.contour) || !isIndex(ref.index)) return undefined;
  return shape.contours.at(ref.contour)?.points.at(ref.index);
}

function setHandle(p: ShapePoint, side: HandleSide, to: Point): void {
  if (side === "in") p.in = to;
  else p.out = to;
}

/** Axes a point is pinned to: a chain end on a mirror axis has to stay on it. */
function pinnedAxes(shape: CustomShape, ref: PointRef, box: Box): { x: boolean; y: boolean } {
  const points = shape.contours[ref.contour]?.points ?? [];
  const isEnd = ref.index === 0 || ref.index === points.length - 1;
  const p = points[ref.index];
  const on = (axis: "x" | "y", at: number) =>
    isEnd && !!p && shape.mirror.includes(axis) && Math.abs(p[axis] - at) < ON_AXIS_MM;
  return { x: on("x", box.width / 2), y: on("y", box.height / 2) };
}

/** Moves points (with their handles) by a delta; chain ends on a mirror axis slide along it. */
export function movePoints(
  shape: CustomShape,
  refs: readonly PointRef[],
  delta: Point,
  box: Box,
): void {
  for (const ref of refs) {
    const p = pointAt(shape, ref);
    if (!p) continue;
    const pinned = pinnedAxes(shape, ref, box);
    const d = { x: pinned.x ? 0 : delta.x, y: pinned.y ? 0 : delta.y };
    p.x += d.x;
    p.y += d.y;
    if (p.in) p.in = add(p.in, d);
    if (p.out) p.out = add(p.out, d);
  }
}

/** Puts a point at a spot, keeping its handles where they are relative to it. */
export function placePoint(shape: CustomShape, ref: PointRef, to: Point, box: Box): void {
  const p = pointAt(shape, ref);
  if (p) movePoints(shape, [ref], sub(to, p), box);
}

/** Moves one handle; a smooth point turns the other handle with it, a symmetric one mirrors it. */
export function moveHandle(shape: CustomShape, ref: PointRef, side: HandleSide, to: Point): void {
  const p = pointAt(shape, ref);
  if (!p) return;
  setHandle(p, side, to);
  const other: HandleSide = side === "in" ? "out" : "in";
  const v = sub(to, p);
  const length = Math.hypot(v.x, v.y);
  if (p.type === "corner" || length === 0) return;
  const opposite = other === "in" ? p.in : p.out;
  const keep = p.type === "symmetric" || !opposite ? length : Math.hypot(...xy(sub(opposite, p)));
  setHandle(p, other, { x: p.x - (v.x / length) * keep, y: p.y - (v.y / length) * keep });
}

const xy = (v: Point): [number, number] => [v.x, v.y];

/** Neighbours of a point along its closed contour. */
function neighbours(shape: CustomShape, ref: PointRef): [ShapePoint, ShapePoint] {
  const points = shape.contours[ref.contour]!.points;
  const n = points.length;
  return [points[(ref.index - 1 + n) % n]!, points[(ref.index + 1) % n]!];
}

/**
 * Changes how a point joins its sides. A corner drops its handles; a smooth or
 * symmetric point without handles gets them along the line between its neighbours.
 */
export function setPointType(shape: CustomShape, ref: PointRef, type: ShapePointType): void {
  const p = pointAt(shape, ref);
  if (!p) return;
  p.type = type;
  if (type === "corner") {
    delete p.in;
    delete p.out;
    return;
  }
  p.radius = 0;
  const [prev, next] = neighbours(shape, ref);
  const dir = sub(next, prev);
  const length = Math.hypot(dir.x, dir.y) || 1;
  const reach = (side: Point) => Math.hypot(...xy(sub(side, p))) * HANDLE_SHARE;
  const unit = { x: dir.x / length, y: dir.y / length };
  p.out ??= { x: p.x + unit.x * reach(next), y: p.y + unit.y * reach(next) };
  p.in ??= { x: p.x - unit.x * reach(prev), y: p.y - unit.y * reach(prev) };
  if (p.out) moveHandle(shape, ref, "out", p.out);
}

const roundMm = (v: number) => Math.round(v * 1000) / 1000;

/** Moves the art of both sides with the outline, so it stays where it was on the shape. */
function shiftContent(template: Partial<Pick<Template, "face" | "back">>, shift: Point): void {
  for (const side of [template.face, template.back])
    for (const node of side?.children ?? []) {
      node.transform.x += shift.x;
      node.transform.y += shift.y;
    }
}

/**
 * Shifts a template's custom outline so its bounds start at the trim corner and
 * sizes the box to them; the sides' art moves along. Returns the shift, so a
 * view can follow the outline.
 */
export function fitTemplateToShape(
  template: Pick<Template, "width" | "height" | "shape"> & Partial<Pick<Template, "face" | "back">>,
): Point {
  const shape = template.shape;
  const none = { x: 0, y: 0 };
  if (shape.kind !== "custom") return none;
  const b = customShapeBounds(shape, template);
  if (!(b.width > 0 && b.height > 0)) return none;
  const shift = { x: -b.x || 0, y: -b.y || 0 };
  if (Math.abs(shift.x) > ON_AXIS_MM || Math.abs(shift.y) > ON_AXIS_MM) {
    for (const contour of shape.contours)
      for (const p of contour.points) {
        Object.assign(p, add(p, shift));
        if (p.in) p.in = add(p.in, shift);
        if (p.out) p.out = add(p.out, shift);
      }
    shiftContent(template, shift);
  }
  template.width = roundMm(b.width);
  template.height = roundMm(b.height);
  return shift;
}
