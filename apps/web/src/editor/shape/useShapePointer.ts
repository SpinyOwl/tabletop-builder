import { useState, type PointerEvent as RPointerEvent, type RefObject } from "react";
import { boxBetween, customShapePath, primitiveContour, snapPoint, type Template } from "@ttb/core";
import { useProjectStore } from "../../state/context";
import { useEditor } from "../editorStore";
import { editableShape } from "./editableShape";
import { dragShape, finishShapeDrag, hitOf, startPointsDrag, type ShapeDrag } from "./shapeDrag";
import { samePoint, useShapeEditor, type ShapeTool } from "./shapeStore";
import { addPrimitive, isSegment, penInsert, penPlace } from "./shapeTools";

interface Pt {
  x: number;
  y: number;
}
type Press = RPointerEvent<SVGSVGElement>;

const isPrimitive = (tool: string): tool is "rect" | "ellipse" | "polygon" =>
  tool === "rect" || tool === "ellipse" || tool === "polygon";

/** The outline of the primitive being dragged out, drawn before it is added. */
function primitivePreview(drag: ShapeDrag | null, tool: ShapeTool, sides: number) {
  if (drag?.kind !== "primitive" || (tool !== "rect" && tool !== "ellipse" && tool !== "polygon"))
    return undefined;
  const box = boxBetween(drag.from, drag.to, drag.square);
  const contour = primitiveContour(tool, box, sides);
  return customShapePath({ kind: "custom", mirror: "none", contours: [contour] }, box);
}

const CURSORS: Partial<Record<ShapeTool, string>> = {
  pen: "crosshair",
  rect: "crosshair",
  ellipse: "crosshair",
  polygon: "crosshair",
  hand: "grab",
};

/**
 * Pointer handling of the shape canvas: each tool's press, drag and release.
 * Returns the handlers, the primitive being drawn and the cursor.
 */
export function useShapePointer(
  template: Template,
  svg: RefObject<SVGSVGElement | null>,
  { spaceHeld, onCursor }: { spaceHeld: boolean; onCursor(p: Pt): void },
) {
  const store = useProjectStore();
  const { zoom, pan, snap, setView } = useEditor();
  const shapeEditor = useShapeEditor();
  const [drag, setDrag] = useState<ShapeDrag | null>(null);
  const doc = store.getState();
  const id = template.id;

  const point = (e: RPointerEvent): Pt => {
    const r = svg.current!.getBoundingClientRect();
    return { x: pan.x + (e.clientX - r.left) / zoom, y: pan.y + (e.clientY - r.top) / zoom };
  };
  const snapped = (e: RPointerEvent) => snapPoint(point(e), e.altKey ? 0 : snap);
  const follow = (shift: Pt) => {
    if (shift.x || shift.y) setView(zoom, { x: pan.x + shift.x, y: pan.y + shift.y });
  };
  const startPan = (e: Press) => setDrag({ kind: "pan", from: { x: e.clientX, y: e.clientY } });

  const pressPoints = (e: Press) => {
    const { selection, select, toggle } = shapeEditor;
    const hit = hitOf(e.target);
    if (!hit) {
      select([]);
      return startPan(e);
    }
    if (!hit.side && e.shiftKey) return toggle(hit.at);
    doc.begin();
    if (hit.side) return setDrag({ kind: "handle", at: hit.at, side: hit.side });
    const picked = selection.some((r) => samePoint(r, hit.at));
    const refs = picked ? selection : [hit.at];
    if (!picked) select(refs);
    setDrag(startPointsDrag(editableShape(template), hit.at, refs, point(e)));
  };

  const pressPen = (e: Press) => {
    const { pen, setPen, select } = shapeEditor;
    const hit = hitOf(e.target);
    const closes = pen && "contour" in pen && hit?.at.contour === pen.contour && hit.at.index === 0;
    if (closes) return setPen(null);
    if (isSegment(e.target)) {
      const at = penInsert(doc, id, point(e));
      return select(at ? [at] : []);
    }
    const step = penPlace(doc, id, pen, snapped(e));
    setPen(step.pen);
    if (step.select) select(step.select);
    if (step.drag) setDrag(step.drag);
  };

  const onPointerDown = (e: Press) => {
    if (e.button !== 0) return;
    svg.current!.setPointerCapture(e.pointerId);
    const { tool } = shapeEditor;
    if (tool === "hand" || spaceHeld) return startPan(e);
    if (tool === "points") return pressPoints(e);
    if (tool === "pen") return pressPen(e);
    const p = snapped(e);
    setDrag({ kind: "primitive", from: p, to: p, square: e.shiftKey });
  };

  const onPointerMove = (e: Press) => {
    onCursor(point(e));
    if (!drag) return;
    if (drag.kind === "pan") {
      setView(zoom, {
        x: pan.x - (e.clientX - drag.from.x) / zoom,
        y: pan.y - (e.clientY - drag.from.y) / zoom,
      });
      return startPan(e);
    }
    if (drag.kind === "primitive") return setDrag({ ...drag, to: snapped(e), square: e.shiftKey });
    dragShape(doc, id, drag, { p: point(e), step: e.altKey ? 0 : snap });
  };

  const onPointerUp = () => {
    const { tool, sides, select, setTool } = shapeEditor;
    if (drag?.kind === "primitive" && isPrimitive(tool)) {
      const added = addPrimitive(doc, id, { ...drag, kind: tool, sides });
      if (added) {
        follow(added.shift);
        select(added.refs);
        setTool("points");
      }
    } else if (drag && drag.kind !== "pan") follow(finishShapeDrag(doc, id));
    setDrag(null);
  };

  const { tool, sides } = shapeEditor;
  return {
    preview: primitivePreview(drag, tool, sides),
    cursor: drag?.kind === "pan" || spaceHeld ? "grab" : (CURSORS[tool] ?? "default"),
    handlers: { onPointerDown, onPointerMove, onPointerUp },
  };
}
