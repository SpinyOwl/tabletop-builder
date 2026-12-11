import {
  appendPoint,
  boxBetween,
  insertPoint,
  nearestSegmentSpot,
  primitiveContour,
  type PointRef,
  type PrimitiveKind,
} from "@ttb/core";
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
  let at: PointRef = { contour: 0, index: 0 };
  doc.update((d) => {
    const shape = draftShape(d, templateId);
    if ("contour" in pen) {
      at = appendPoint(shape, pen.contour, p);
      return;
    }
    shape.contours.push({ points: [] });
    const contour = shape.contours.length - 1;
    appendPoint(shape, contour, pen.start);
    at = appendPoint(shape, contour, p);
  });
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
    const shape = draftShape(d, templateId);
    const contour = primitiveContour(input.kind, box, input.sides);
    shape.contours.push(contour);
    const c = shape.contours.length - 1;
    refs = contour.points.map((_, index) => ({ contour: c, index }));
  });
  return { refs, shift: finishShapeDrag(doc, templateId) };
}
