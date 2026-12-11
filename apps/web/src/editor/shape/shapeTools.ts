import {
  appendPoint,
  boxBetween,
  insertPoint,
  nearestSegmentSpot,
  primitiveContour,
  unmirrorShape,
  type CustomShape,
  type PointRef,
  type Project,
  type PrimitiveKind,
} from "@ttb/core";
import { getTemplate } from "../commands";
import { draftShape } from "./editableShape";
import { finishShapeDrag, type ShapeDocument, type ShapeDrag } from "./shapeDrag";
import type { PenState } from "./shapeStore";

interface Pt {
  x: number;
  y: number;
}

/** Primitives smaller than this (mm) are a stray click, not a shape. */
const MIN_PRIMITIVE_MM = 0.5;

/** True when the pressed element is an outline segment the pen can add a point to. */
export function isSegment(target: EventTarget | null): boolean {
  return target instanceof Element && target.hasAttribute("data-segment");
}

/**
 * The draft shape ready for a new closed contour: a mirror would treat it as an
 * axis-to-axis chain, so the mirror is written out into points first.
 */
function shapeForNewContour(d: Project, templateId: string): CustomShape {
  const shape = draftShape(d, templateId);
  if (shape.mirror === "none") return shape;
  const full = unmirrorShape(shape, getTemplate(d, templateId)!);
  shape.contours = full.contours;
  shape.mirror = "none";
  return shape;
}

/** What a pen press did: the pen's next state and the drag that pulls the new point's handles. */
export interface PenStep {
  pen: PenState;
  drag?: Extract<ShapeDrag, { kind: "pen" }>;
  select?: PointRef[];
}

/**
 * A pen click on empty space: the first click only remembers the spot, the
 * second makes a two-point contour, later ones extend it.
 */
export function penPlace(doc: ShapeDocument, templateId: string, pen: PenState, p: Pt): PenStep {
  if (!pen) return { pen: { start: p } };
  doc.begin();
  let at: PointRef | undefined;
  doc.update((d) => {
    if ("contour" in pen) {
      const shape = draftShape(d, templateId);
      // The contour may be gone (undone, deleted); the click then starts a new one.
      if (shape.contours[pen.contour]) at = appendPoint(shape, pen.contour, p);
      return;
    }
    const shape = shapeForNewContour(d, templateId);
    shape.contours.push({ points: [] });
    const contour = shape.contours.length - 1;
    appendPoint(shape, contour, pen.start);
    at = appendPoint(shape, contour, p);
  });
  if (!at) {
    doc.commit();
    return { pen: { start: p } };
  }
  return { pen: { contour: at.contour }, drag: { kind: "pen", at }, select: [at] };
}

/** A pen click on the outline adds a point there without changing the curve. */
export function penInsert(doc: ShapeDocument, templateId: string, p: Pt): PointRef | undefined {
  let at: PointRef | undefined;
  doc.begin();
  doc.update((d) => {
    const shape = draftShape(d, templateId);
    const spot = nearestSegmentSpot(shape, p);
    if (spot) at = insertPoint(shape, spot);
  });
  finishShapeDrag(doc, templateId);
  return at;
}

/**
 * Adds the dragged primitive as a new contour. Returns its points (to select)
 * and the outline's shift, or nothing for a stray click.
 */
export function addPrimitive(
  doc: ShapeDocument,
  templateId: string,
  input: { kind: PrimitiveKind; from: Pt; to: Pt; square: boolean; sides: number },
): { refs: PointRef[]; shift: Pt } | undefined {
  const box = boxBetween(input.from, input.to, input.square);
  if (box.width < MIN_PRIMITIVE_MM || box.height < MIN_PRIMITIVE_MM) return undefined;
  let refs: PointRef[] = [];
  doc.begin();
  doc.update((d) => {
    const shape = shapeForNewContour(d, templateId);
    const contour = primitiveContour(input.kind, box, input.sides);
    shape.contours.push(contour);
    const c = shape.contours.length - 1;
    refs = contour.points.map((_, index) => ({ contour: c, index }));
  });
  return { refs, shift: finishShapeDrag(doc, templateId) };
}
