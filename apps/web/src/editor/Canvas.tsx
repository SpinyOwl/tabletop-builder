import { useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { findNode, withGridTables, type Component, type GroupNode, type Project } from "@ttb/core";
import { renderSide, type RenderContext } from "@ttb/render-svg";
import { useStore } from "zustand";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { getComponent, globalBounds, sideRoot } from "./commands";
import { useMechanicsContext } from "./parts/useMechanicsContext";
import { useEditor, type Side } from "./editorStore";
import { toReact } from "./toReact";
import { normBox, sizeOf, type Box, type Pt } from "./canvas/geometry";
import { useElementSize, useSpaceHeld, useWheelNavigation } from "./canvas/hooks";
import { Guides, SelectionLayer } from "./canvas/Overlays";
import { BrushPreview } from "./canvas/BrushPreview";
import { CellTip } from "./canvas/CellTip";
import { LabelEdit, type LabelTarget } from "./canvas/LabelEdit";
import { isMapTool } from "./canvas/paint";
import { SelectedJointHandles } from "./canvas/JointHandles";
import { MotionBadge } from "./canvas/MotionBadge";
import { ExplodedParts } from "./canvas/ExplodedParts";
import { SnapLines } from "./canvas/SnapLines";
import { TrackHandles } from "./canvas/TrackHandles";
import { MatDefs } from "./canvas/Mat";
import { Pasteboard } from "./canvas/Pasteboard";
import { AtFrame, OtherSide, OtherSidesOverlay, Paper } from "./canvas/SideFrames";
import { frameAt } from "./canvas/sides";
import { useSideLayout } from "./canvas/useSideLayout";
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

/** The cutting mat: covers the viewport except each shown side with its bleed. */
function selectionBoxes(root: GroupNode, selection: string[]) {
  const boxes = selection
    .map((id) => ({ id, b: globalBounds(root, id) }))
    .filter((x): x is { id: string; b: Box } => !!x.b);
  const single = selection.length === 1 ? findNode(root, selection[0]!) : undefined;
  const resizable = single && sizeOf(single) && !single.locked && single.transform.rotate === 0;
  return { boxes, handles: resizable ? boxes[0]?.b : undefined };
}

/** The edited side with map cells as drawn (linked tables included), for hit tests and the brush. */
function shownRoot(component: Component, side: Side, project: Project): GroupNode | undefined {
  const root = sideRoot(component, side);
  return root && withGridTables(root, project);
}

export function Canvas(props: Props) {
  const { componentId, renderCtx, onPlaceImage, onCursor, shown } = props;
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const component = shown ?? getComponent(project, componentId)!;
  const editor = useEditor();
  const { locale } = useI18n();
  const { side, zoom, pan, selection, showGuides, setSide } = editor;
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const size = useElementSize(wrap);
  const spaceHeld = useSpaceHeld();
  const [drag, setDrag] = useState<Drag | null>(null);
  const [hover, setHover] = useState<Pt | null>(null);
  const [labelled, setLabelled] = useState<LabelTarget | null>(null);
  useWheelNavigation(svg, zoom > 0);

  const { frames, active, others } = useSideLayout(component, size);

  const faceCtx = useMechanicsContext(component, renderCtx);
  const rendered = useMemo(
    () => renderSide(component, side, side === "face" ? faceCtx : renderCtx),
    [component, side, renderCtx, faceCtx],
  );
  const root = shownRoot(component, side, project);
  if (!root) return <div ref={wrap} className="canvas-wrap" />;

  const { begin, commit } = store.getState();
  const update = props.update ?? store.getState().update;
  const ctx: PointerContext = {
    ...{ root, component, componentId, editor, spaceHeld, drag, setDrag, onPlaceImage },
    ...{ begin, commit, update, lang: locale },
  };
  /** Pointer in canvas mm, before moving into the edited side's coordinates. */
  const canvasPoint = (e: RPointerEvent<SVGSVGElement>) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: pan.x + (e.clientX - r.left) / zoom, y: pan.y + (e.clientY - r.top) / zoom };
  };
  const input = (e: RPointerEvent<SVGSVGElement>): PointerInput => {
    const p = canvasPoint(e);
    return { ...e, p: { x: p.x - active.x, y: p.y }, target: e.target };
  };
  /** A click on a side that is shown but not edited switches editing to it. */
  const switchedSide = (e: RPointerEvent<SVGSVGElement>) => {
    const hit = e.button === 0 && editor.tool === "select" && !spaceHeld;
    const other = hit ? frameAt(component, others, canvasPoint(e)) : undefined;
    if (other) setSide(other.side);
    return !!other;
  };

  const px = 1 / (zoom || 1); // one screen pixel in mm
  const view = { x: pan.x, y: pan.y, w: size.w * px, h: size.h * px };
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
            if (switchedSide(e)) return;
            svg.current!.setPointerCapture(e.pointerId);
            pointerDown(ctx, input(e));
          }}
          onPointerMove={(e) => {
            const i = input(e);
            onCursor(i.p);
            setHover(isMapTool(editor.tool) ? i.p : null);
            pointerMove(ctx, i);
          }}
          onPointerUp={() => pointerUp(ctx)}
          onClick={() =>
            editor.tool === "cellLabel" && setLabelled(useEditor.getState().activeCell)
          }
          onDoubleClick={() =>
            editor.tool === "select" && setLabelled(useEditor.getState().activeSpace)
          }
          onPointerLeave={() => {
            onCursor(null);
            setHover(null);
          }}
          data-testid="canvas"
        >
          <defs>
            <MatDefs px={px} />
            {rendered.defs.map((d, i) => toReact(d, i))}
          </defs>
          {others.map((f) => (
            <OtherSide key={f.side} component={component} frame={f} renderCtx={renderCtx} />
          ))}
          <AtFrame frame={active}>
            <Paper component={component} />
            {toReact(rendered.content)}
          </AtFrame>
          <Pasteboard component={component} view={view} frames={frames} />
          <OtherSidesOverlay {...{ component, frames, active, px, showGuides }} />
          <AtFrame frame={active}>
            <ExplodedParts component={component} renderCtx={renderCtx} px={px} />
            {showGuides && <Guides component={component} px={px} />}
            <SelectionLayer boxes={boxes} handles={handles} marquee={marquee} px={px} />
            <BrushPreview root={root} at={hover} terrains={project.terrains} px={px} />
            <CellTip root={root} at={hover} px={px} />
            <TrackHandles root={root} selection={selection} px={px} />
            <SelectedJointHandles {...{ component, side, selection, px }} hidden={!!drag} />
            <MotionBadge component={component} px={px} />
            {(drag?.kind === "move" || drag?.kind === "resize") && (
              <SnapLines guides={drag.guides} component={component} px={px} />
            )}
          </AtFrame>
        </svg>
      )}
      <LabelEdit
        {...{ root, componentId, update }}
        target={labelled}
        frameX={active.x}
        onClose={() => setLabelled(null)}
      />
    </div>
  );
}
