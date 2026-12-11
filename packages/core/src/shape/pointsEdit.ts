import type { CustomShape, ShapePoint } from "../model/shape";
import type { Point } from "../path/types";
import { moveHandle, type PointRef } from "./edit";

/** A spot on a contour's segment from point `index` to the next one, at curve parameter `t`. */
export interface SegmentSpot {
  contour: number;
  index: number;
  t: number;
  distance: number;
}

const SAMPLES = 24;
const MIN_POINTS = 2;

const lerp = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/** The four control points of the segment from one point to the next. */
function controls(from: ShapePoint, to: ShapePoint): [Point, Point, Point, Point] {
  return [from, from.out ?? from, to.in ?? to, to];
}

/** De Casteljau split of a cubic at t: the left and right control polygons share the middle. */
function split(c: [Point, Point, Point, Point], t: number) {
  const ab = lerp(c[0], c[1], t);
  const bc = lerp(c[1], c[2], t);
  const cd = lerp(c[2], c[3], t);
  const abc = lerp(ab, bc, t);
  const bcd = lerp(bc, cd, t);
  return { ab, abc, mid: lerp(abc, bcd, t), bcd, cd };
}

/**
 * Segments a user can edit: every segment of a contour, but without the
 * closing one when a mirror draws the rest of the loop.
 */
export function editableSegmentCount(shape: CustomShape, contour: number): number {
  const n = shape.contours[contour]?.points.length ?? 0;
  return shape.mirror === "none" ? n : n - 1;
}

const isCurved = (from: ShapePoint, to: ShapePoint) => !!from.out || !!to.in;

/** The point at t of the segment: a straight one is walked evenly. */
function pointOn(from: ShapePoint, to: ShapePoint, t: number): Point {
  return isCurved(from, to) ? split(controls(from, to), t).mid : lerp(from, to, t);
}

/** The closest spot on the shape's editable segments to a point. */
export function nearestSegmentSpot(shape: CustomShape, p: Point): SegmentSpot | undefined {
  let best: SegmentSpot | undefined;
  shape.contours.forEach((contour, c) => {
    const points = contour.points;
    for (let i = 0; i < editableSegmentCount(shape, c); i++) {
      const from = points[i]!;
      const to = points[(i + 1) % points.length]!;
      for (let s = 1; s < SAMPLES; s++) {
        const t = s / SAMPLES;
        const q = pointOn(from, to, t);
        const distance = Math.hypot(q.x - p.x, q.y - p.y);
        if (!best || distance < best.distance) best = { contour: c, index: i, t, distance };
      }
    }
  });
  return best;
}

/**
 * Inserts a point into a segment without changing its curve. A straight
 * segment gets a corner, a curved one a smooth point. Returns its ref.
 */
export function insertPoint(shape: CustomShape, spot: SegmentSpot): PointRef {
  const points = shape.contours[spot.contour]!.points;
  const from = points[spot.index]!;
  const to = points[(spot.index + 1) % points.length]!;
  const curved = isCurved(from, to);
  const parts = split(controls(from, to), spot.t);
  const at = pointOn(from, to, spot.t);
  const point: ShapePoint = { x: at.x, y: at.y, type: curved ? "smooth" : "corner", radius: 0 };
  if (curved) {
    from.out = parts.ab;
    to.in = parts.cd;
    point.in = parts.abc;
    point.out = parts.bcd;
  }
  points.splice(spot.index + 1, 0, point);
  return { contour: spot.contour, index: spot.index + 1 };
}

/**
 * Removes points; a contour left with fewer than two points goes too. Refuses
 * (returns false, changes nothing) when no contour would be left.
 */
export function deletePoints(shape: CustomShape, refs: readonly PointRef[]): boolean {
  const kept = shape.contours.map((contour, c) => ({
    points: contour.points.filter((_, i) => !refs.some((r) => r.contour === c && r.index === i)),
  }));
  const contours = kept.filter((c) => c.points.length >= MIN_POINTS);
  if (contours.length === 0) return false;
  shape.contours = contours;
  return true;
}

/** Adds a straight corner point at the end of a contour (the pen's next click). */
export function appendPoint(shape: CustomShape, contour: number, p: Point): PointRef {
  const points = shape.contours[contour]!.points;
  points.push({ x: p.x, y: p.y, type: "corner", radius: 0 });
  return { contour, index: points.length - 1 };
}

/** Pulls a point's handles out to a spot, as the pen does on drag: the point turns symmetric. */
export function pullHandles(shape: CustomShape, ref: PointRef, to: Point): void {
  const p = shape.contours[ref.contour]?.points[ref.index];
  if (!p) return;
  if (p.type === "corner") p.type = "symmetric";
  p.radius = 0;
  moveHandle(shape, ref, "out", to);
}
