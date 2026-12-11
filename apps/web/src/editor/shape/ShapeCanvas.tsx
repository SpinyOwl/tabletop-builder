import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import type { Template } from "@ttb/core";
import { renderSide, type RenderContext } from "@ttb/render-svg";
import { useProjectStore } from "../../state/context";
import { useEditor } from "../editorStore";
import { toReact } from "../toReact";
import { useElementSize, useSpaceHeld, useWheelNavigation } from "../canvas/hooks";
import { Guides } from "../canvas/Overlays";
import { MatDefs } from "../canvas/Mat";
import { Pasteboard } from "../canvas/Pasteboard";
import { Paper } from "../canvas/SideFrames";
import type { SideFrame } from "../canvas/sides";
import { fitView } from "../view";
import { editableShape } from "./editableShape";
import { ShapeOverlay } from "./ShapeOverlay";
import { dragShape, finishShapeDrag, hitOf, startPointsDrag, type ShapeDrag } from "./shapeDrag";
import { samePoint, useShapeEditor } from "./shapeStore";

interface Props {
  template: Template;
  renderCtx: RenderContext;
  onCursor(p: { x: number; y: number } | null): void;
}

/** The face drawn faded and grey under the outline, so the shape can follow the art. */
function Underlay({ template, renderCtx }: { template: Template; renderCtx: RenderContext }) {
  const rendered = useMemo(() => renderSide(template, "face", renderCtx), [template, renderCtx]);
  return (
    <g className="shape-underlay" pointerEvents="none">
      <defs>{rendered.defs.map((d, i) => toReact(d, i))}</defs>
      {toReact(rendered.content)}
    </g>
  );
}

const FACE_ONLY: SideFrame[] = [{ side: "face", x: 0 }];

/** Fits the face with its bleed into the viewport once the viewport has a size. */
function useFaceFit(template: Template, size: { w: number; h: number }) {
  const fitted = useRef(false);
  useEffect(() => {
    if (fitted.current || size.w === 0 || size.h === 0) return;
    fitted.current = true;
    fitView(template, "face", size, useEditor.getState().setView);
  }, [template, size]);
}

/** The Shape mode canvas: drag points and handles of the template's outline on the cutting mat. */
export function ShapeCanvas({ template, renderCtx, onCursor }: Props) {
  const store = useProjectStore();
  const { zoom, pan, snap, showGuides, setView } = useEditor();
  const { tool, selection, underlay, select, toggle } = useShapeEditor();
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const size = useElementSize(wrap);
  const spaceHeld = useSpaceHeld();
  const [drag, setDrag] = useState<ShapeDrag | null>(null);
  useWheelNavigation(svg, zoom > 0);
  useFaceFit(template, size);
  const shape = editableShape(template);
  const doc = store.getState();

  const point = (e: RPointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: pan.x + (e.clientX - r.left) / zoom, y: pan.y + (e.clientY - r.top) / zoom };
  };

  const onDown = (e: RPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    svg.current!.setPointerCapture(e.pointerId);
    const p = point(e);
    const hit = tool === "points" && !spaceHeld ? hitOf(e.target) : undefined;
    if (!hit) {
      if (tool === "points" && !spaceHeld) select([]);
      setDrag({ kind: "pan", from: { x: e.clientX, y: e.clientY } });
      return;
    }
    if (!hit.side && e.shiftKey) return toggle(hit.at);
    doc.begin();
    if (hit.side) return setDrag({ kind: "handle", at: hit.at, side: hit.side });
    const picked = selection.some((r) => samePoint(r, hit.at));
    const refs = picked ? selection : [hit.at];
    if (!picked) select(refs);
    setDrag(startPointsDrag(shape, hit.at, refs, p));
  };

  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    const p = point(e);
    onCursor(p);
    if (!drag) return;
    if (drag.kind === "pan") {
      setView(zoom, {
        x: pan.x - (e.clientX - drag.from.x) / zoom,
        y: pan.y - (e.clientY - drag.from.y) / zoom,
      });
      setDrag({ kind: "pan", from: { x: e.clientX, y: e.clientY } });
      return;
    }
    dragShape(doc, template.id, drag, { p, step: e.altKey ? 0 : snap });
  };

  const onUp = () => {
    if (drag && drag.kind !== "pan") {
      const shift = finishShapeDrag(doc, template.id);
      if (shift.x || shift.y) setView(zoom, { x: pan.x + shift.x, y: pan.y + shift.y });
    }
    setDrag(null);
  };

  const px = 1 / (zoom || 1);
  const view = { x: pan.x, y: pan.y, w: size.w * px, h: size.h * px };
  const grabbing = drag?.kind === "pan" || tool === "hand" || spaceHeld;
  return (
    <div ref={wrap} className="canvas-wrap">
      {zoom > 0 && (
        <svg
          ref={svg}
          className="canvas shape-canvas"
          width={size.w}
          height={size.h}
          viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
          style={{ cursor: grabbing ? "grab" : "default" }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={() => onCursor(null)}
          data-testid="shape-canvas"
        >
          <defs>
            <MatDefs px={px} />
          </defs>
          <Paper template={template} />
          {underlay && <Underlay template={template} renderCtx={renderCtx} />}
          <Pasteboard template={template} view={view} frames={FACE_ONLY} />
          {showGuides && <Guides template={template} px={px} />}
          <ShapeOverlay template={template} shape={shape} selection={selection} px={px} />
        </svg>
      )}
    </div>
  );
}
