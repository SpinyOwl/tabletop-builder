import { useEffect, useMemo, useRef } from "react";
import { boxBetween, primitiveContour, customShapePath, type Template } from "@ttb/core";
import { renderSide, type RenderContext } from "@ttb/render-svg";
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
import type { ShapeDrag } from "./shapeDrag";
import { useShapeEditor, type ShapeTool } from "./shapeStore";
import { useShapePointer } from "./useShapePointer";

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

/** The Shape mode canvas: edit the template's outline with the mode's tools on the cutting mat. */
export function ShapeCanvas({ template, renderCtx, onCursor }: Props) {
  const { zoom, pan, showGuides } = useEditor();
  const { tool, selection, underlay, pen, sides } = useShapeEditor();
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const size = useElementSize(wrap);
  const spaceHeld = useSpaceHeld();
  const { drag, point, handlers } = useShapePointer(template, svg, spaceHeld);
  useWheelNavigation(svg, zoom > 0);
  useFaceFit(template, size);
  const shape = editableShape(template);

  const px = 1 / (zoom || 1);
  const view = { x: pan.x, y: pan.y, w: size.w * px, h: size.h * px };
  const cursor = drag?.kind === "pan" || spaceHeld ? "grab" : (CURSORS[tool] ?? "default");
  const preview = primitivePreview(drag, tool, sides);
  return (
    <div ref={wrap} className="canvas-wrap">
      {zoom > 0 && (
        <svg
          ref={svg}
          className="canvas shape-canvas"
          width={size.w}
          height={size.h}
          viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
          style={{ cursor }}
          {...handlers}
          onPointerMove={(e) => {
            onCursor(point(e));
            handlers.onPointerMove(e);
          }}
          onPointerLeave={() => onCursor(null)}
          data-testid="shape-canvas"
          data-tool={tool}
        >
          <defs>
            <MatDefs px={px} />
          </defs>
          <Paper template={template} />
          {underlay && <Underlay template={template} renderCtx={renderCtx} />}
          <Pasteboard template={template} view={view} frames={FACE_ONLY} />
          {showGuides && <Guides template={template} px={px} />}
          <ShapeOverlay
            template={template}
            shape={shape}
            selection={selection}
            px={px}
            segments={tool === "pen"}
            penStart={pen && "start" in pen ? pen.start : undefined}
            preview={preview}
          />
        </svg>
      )}
    </div>
  );
}
