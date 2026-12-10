import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { findNode, type Component, type GroupNode, type Project } from "@ttb/core";
import { renderSide, type RenderContext } from "@ttb/render-svg";
import { useStore } from "zustand";
import { useProjectStore } from "../state/context";
import { getComponent, globalBounds, sideRoot } from "./commands";
import { useEditor } from "./editorStore";
import { toReact } from "./toReact";
import { fitView } from "./view";
import { normBox, sizeOf, type Box, type Pt } from "./canvas/geometry";
import { useElementSize, useSpaceHeld, useWheelNavigation } from "./canvas/hooks";
import { Guides, SelectionLayer } from "./canvas/Overlays";
import { SnapLines } from "./canvas/SnapLines";
import { MAT_FILL, MatDefs } from "./canvas/Mat";
import {
  cursorFor,
  pointerDown,
  pointerMove,
  pointerUp,
  type Drag,
  type PointerContext,
  type PointerInput,
} from "./canvas/pointer";

interface Props {
  componentId: string;
  renderCtx: RenderContext;
  /** What to draw and edit instead of the stored component (one card's own copy). */
  shown?: Component | undefined;
  /** Where edits go; the project store by default. */
  update?: ((recipe: (draft: Project) => void) => void) | undefined;
  onPlaceImage(at: Pt): void;
  onCursor(p: Pt | null): void;
}

/** The cutting mat: covers the viewport except the card with its bleed. */
function pasteboardPath(c: Component, view: Box): string {
  const b = c.bleed;
  const outer = `M${view.x - 10} ${view.y - 10}h${view.w + 20}v${view.h + 20}h${-view.w - 20}Z`;
  const inner = `M${-b} ${-b}v${c.height + 2 * b}h${c.width + 2 * b}v${-c.height - 2 * b}Z`;
  return `${outer} ${inner}`;
}

function selectionBoxes(root: GroupNode, selection: string[]) {
  const boxes = selection
    .map((id) => ({ id, b: globalBounds(root, id) }))
    .filter((x): x is { id: string; b: Box } => !!x.b);
  const single = selection.length === 1 ? findNode(root, selection[0]!) : undefined;
  const resizable = single && sizeOf(single) && !single.locked && single.transform.rotate === 0;
  return { boxes, handles: resizable ? boxes[0]?.b : undefined };
}

export function Canvas(props: Props) {
  const { componentId, renderCtx, onPlaceImage, onCursor, shown } = props;
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const component = shown ?? getComponent(project, componentId)!;
  const editor = useEditor();
  const { side, zoom, pan, selection, showGuides, setView } = editor;
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const size = useElementSize(wrap);
  const spaceHeld = useSpaceHeld();
  const [drag, setDrag] = useState<Drag | null>(null);
  useWheelNavigation(svg, zoom > 0);

  // Fit the component on first show.
  useEffect(() => {
    if (zoom === 0 && size.w > 0 && size.h > 0) fitView(component, size, setView);
  }, [zoom, size, component, setView]);

  const rendered = useMemo(
    () => renderSide(component, side, renderCtx),
    [component, side, renderCtx],
  );
  const root = sideRoot(component, side);
  if (!root) return <div ref={wrap} className="canvas-wrap" />;

  const { begin, commit } = store.getState();
  const update = props.update ?? store.getState().update;
  const ctx: PointerContext = {
    ...{ root, component, componentId, editor, spaceHeld, drag, setDrag, onPlaceImage },
    ...{ begin, commit, update },
  };
  const input = (e: RPointerEvent<SVGSVGElement>): PointerInput => {
    const r = svg.current!.getBoundingClientRect();
    const p = { x: pan.x + (e.clientX - r.left) / zoom, y: pan.y + (e.clientY - r.top) / zoom };
    return { ...e, p, target: e.target };
  };

  const px = 1 / (zoom || 1); // one screen pixel in mm
  const view = { x: pan.x, y: pan.y, w: size.w * px, h: size.h * px };
  const b = component.bleed;
  const { boxes, handles } = selectionBoxes(root, selection);
  const marquee =
    drag?.kind === "create" || drag?.kind === "marquee" ? normBox(drag.start, drag.current) : null;

  return (
    <div ref={wrap} className="canvas-wrap">
      {zoom > 0 && (
        <svg
          ref={svg}
          className="canvas"
          width={size.w}
          height={size.h}
          viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
          style={{ cursor: cursorFor(drag, editor.tool, spaceHeld) }}
          onPointerDown={(e) => {
            svg.current!.setPointerCapture(e.pointerId);
            pointerDown(ctx, input(e));
          }}
          onPointerMove={(e) => {
            const i = input(e);
            onCursor(i.p);
            pointerMove(ctx, i);
          }}
          onPointerUp={() => pointerUp(ctx)}
          onPointerLeave={() => onCursor(null)}
          data-testid="canvas"
        >
          <defs>
            <MatDefs px={px} />
            {rendered.defs.map((d, i) => toReact(d, i))}
          </defs>
          <rect
            className="paper"
            x={-b}
            y={-b}
            width={component.width + 2 * b}
            height={component.height + 2 * b}
          />
          {toReact(rendered.content)}
          <path
            className="pasteboard"
            d={pasteboardPath(component, view)}
            fill={`url(#${MAT_FILL})`}
            fillRule="evenodd"
            pointerEvents="none"
          />
          {showGuides && <Guides component={component} px={px} />}
          <SelectionLayer boxes={boxes} handles={handles} marquee={marquee} px={px} />
          {(drag?.kind === "move" || drag?.kind === "resize") && (
            <SnapLines guides={drag.guides} component={component} px={px} />
          )}
        </svg>
      )}
    </div>
  );
}
