import {
  fitTemplateToShape,
  moveHandle,
  movePoints,
  pullHandles,
  snapPoint,
  type CustomShape,
  type HandleSide,
  type PointRef,
  type Project,
} from "@ttb/core";
import { getTemplate } from "../commands";
import { draftShape } from "./editableShape";

interface Pt {
  x: number;
  y: number;
}

/** What a press on the shape canvas started. */
export type ShapeDrag =
  | { kind: "points"; lead: PointRef; refs: PointRef[]; offset: Pt }
  | { kind: "handle"; at: PointRef; side: HandleSide }
  | { kind: "pen"; at: PointRef }
  | { kind: "primitive"; from: Pt; to: Pt; square: boolean }
  | { kind: "pan"; from: Pt };

/** Drags that edit the document as the pointer moves. */
export type EditDrag = Extract<ShapeDrag, { kind: "points" | "handle" | "pen" }>;

/** Edits go through the project store as one undo step per drag. */
export interface ShapeDocument {
  begin(): void;
  commit(): void;
  update(recipe: (draft: Project) => void): void;
}

/** Reads `data-point="c:i"` or `data-handle="c:i:side"` from the pressed element. */
export function hitOf(target: EventTarget | null): { at: PointRef; side?: HandleSide } | undefined {
  if (!(target instanceof Element)) return undefined;
  const point = target.getAttribute("data-point");
  const handle = target.getAttribute("data-handle");
  const parts = (point ?? handle)?.split(":");
  if (!parts) return undefined;
  const at = { contour: Number(parts[0]), index: Number(parts[1]) };
  return handle ? { at, side: parts[2] as HandleSide } : { at };
}

/** Starts dragging the pressed points: remembers where the pointer grabbed the lead point. */
export function startPointsDrag(
  shape: CustomShape,
  lead: PointRef,
  refs: PointRef[],
  p: Pt,
): Extract<ShapeDrag, { kind: "points" }> {
  const point = shape.contours[lead.contour]!.points[lead.index]!;
  return { kind: "points", lead, refs, offset: { x: point.x - p.x, y: point.y - p.y } };
}

/** Applies a pointer move of a point or handle drag; `step` is the snap step (0 = off). */
export function dragShape(
  doc: ShapeDocument,
  templateId: string,
  drag: EditDrag,
  input: { p: Pt; step: number },
): void {
  doc.update((d) => {
    const shape = draftShape(d, templateId);
    const box = getTemplate(d, templateId)!;
    const to = snapPoint(input.p, input.step);
    if (drag.kind === "handle") return moveHandle(shape, drag.at, drag.side, to);
    if (drag.kind === "pen") return pullHandles(shape, drag.at, to);
    const lead = shape.contours[drag.lead.contour]!.points[drag.lead.index]!;
    const target = snapPoint(
      { x: input.p.x + drag.offset.x, y: input.p.y + drag.offset.y },
      input.step,
    );
    movePoints(shape, drag.refs, { x: target.x - lead.x, y: target.y - lead.y }, box);
  });
}

/**
 * Ends an edit: the trim box follows the outline's new bounds and the step is
 * committed. Returns how far the outline moved in trim coordinates.
 */
export function finishShapeDrag(doc: ShapeDocument, templateId: string): Pt {
  let shift = { x: 0, y: 0 };
  doc.update((d) => {
    shift = fitTemplateToShape(getTemplate(d, templateId)!);
  });
  doc.commit();
  return shift;
}
