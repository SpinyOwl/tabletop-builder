import {
  findNode,
  snap,
  type Template,
  type ContentLang,
  type GroupNode,
  type Joint,
  type Project,
} from "@ttb/core";
import { addNodes, getTemplate, globalBounds, sideRoot } from "../commands";
import { frameIds, topElements, undrawnLayerGroups } from "../plies/plyFrames";
import { usePlyEditor } from "../plies/plyStore";
import type { EditorState, Tool } from "../editorStore";
import {
  applySize,
  boxesIntersect,
  makeNode,
  normBox,
  resizeBox,
  sizeOf,
  snapBox,
  type Box,
  type Handle,
  type Pt,
} from "./geometry";
import { cellSnapShift } from "../grid/snapToCells";
import type { PointKey } from "../track/trackPath";
import { dragPaint, isMapTool, startPaint } from "./paint";
import { dragMotion, startMotion } from "./motionDrag";
import { dragTrackPoint, pickSpace, startTrackPoint } from "./trackGestures";
import { snapMove, snapResize, snapTargets, type AxisTargets, type SnapGuide } from "./snapGuides";
import { nextBelow, onSelection } from "./stack";

/** Smart-snap state of a move or resize: what it can line up with and what it did. */
interface SnapState {
  targets: AxisTargets;
  guides: SnapGuide[];
}

export type Drag =
  | ({
      kind: "move";
      start: Pt;
      orig: Map<string, Pt>;
      moved: boolean;
      box: Box | undefined;
      /** Layer to select instead if the press ends without moving. */
      pick?: string | undefined;
    } & SnapState)
  | ({ kind: "resize"; id: string; handle: Handle; box: Box; origin: Pt; offset: Pt } & SnapState)
  | { kind: "create"; tool: Tool; start: Pt; current: Pt }
  | { kind: "marquee"; start: Pt; current: Pt; additive: boolean }
  | { kind: "pan"; startScreen: Pt; pan: Pt }
  | { kind: "paint"; gridId: string; last: string }
  | { kind: "trackPoint"; id: string; seg: number; key: PointKey }
  /** Test turn or slide of a part: `value` is unsnapped, from the pointer at `from`. */
  | { kind: "motion"; joint: Joint; from: Pt; value: number };

type MoveDrag = Extract<Drag, { kind: "move" }>;

/** Everything the pointer gestures read or change. */
export interface PointerContext {
  root: GroupNode;
  template: Template;
  templateId: string;
  editor: EditorState;
  spaceHeld: boolean;
  drag: Drag | null;
  setDrag(d: Drag | null): void;
  update(recipe: (draft: Project) => void): void;
  begin(): void;
  commit(): void;
  onPlaceImage(at: Pt): void;
  /** Language new layers are named in. */
  lang?: ContentLang;
}

export interface PointerInput {
  /** Pointer position in mm. */
  p: Pt;
  clientX: number;
  clientY: number;
  button: number;
  detail: number;
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  target: EventTarget | null;
}

/** Below this many screen pixels a drag counts as a click. */
const DRAG_THRESHOLD_PX = 3;
const CLICK_BOX_PX = 4;
const DEFAULT_SIZE = { w: 20, h: 12, textH: 8 };
/** Edges and centres within this many screen pixels of a target snap to it. */
const SNAP_PX = 6;

/** Chain of node ids from the hit element up to the side root (deepest first). */
export function hitChain(target: EventTarget | null): string[] {
  const chain: string[] = [];
  let el = target instanceof Element ? target.closest("[data-node-id]") : null;
  while (el) {
    chain.push(el.getAttribute("data-node-id")!);
    el = el.parentElement?.closest("[data-node-id]") ?? null;
  }
  return chain;
}

/** Outermost (or with `deep`, innermost) unlocked node under the pointer; frames are skipped. */
function pickTarget(ctx: PointerContext, chain: string[], deep: boolean): string | undefined {
  const { root } = ctx;
  const frames = frameIds(ctx.template, ctx.editor.side, root);
  const inRoot = chain.filter((id) => !frames.has(id));
  // Locked nodes (or nodes inside locked ones) are not selectable on the canvas.
  if (inRoot.some((x) => findNode(root, x)?.locked)) return undefined;
  return deep ? inRoot[0] : inRoot[inRoot.length - 1];
}

export function withRoot(ctx: PointerContext, d: Project): GroupNode {
  return sideRoot(getTemplate(d, ctx.templateId)!, ctx.editor.side)!;
}

function unionBox(boxes: Box[]): Box | undefined {
  if (!boxes.length) return undefined;
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const w = Math.max(...boxes.map((b) => b.x + b.w)) - x;
  const h = Math.max(...boxes.map((b) => b.y + b.h)) - y;
  return { x, y, w, h };
}

function boundsOf(root: GroupNode, ids: Iterable<string>): Box[] {
  return [...ids].map((id) => globalBounds(root, id)).filter((b): b is Box => !!b);
}

/** Layer groups switched off on the canvas (or all but the active one in solo mode). */
const undrawn = (ctx: PointerContext) =>
  undrawnLayerGroups(ctx.template, ctx.editor.side, usePlyEditor.getState());

/** Elements drawn at the top of the side: on a layered face, those of the layers shown. */
const shownElements = (ctx: PointerContext) =>
  topElements(ctx.template, ctx.editor.side, ctx.root, undrawn(ctx));

/** Snap targets of the sheet and of the visible layers that are not being dragged. */
function targetsExcept(ctx: PointerContext, ids: string[]): AxisTargets {
  const others = shownElements(ctx).filter((n) => n.visible && !ids.includes(n.id));
  return snapTargets(
    ctx.template,
    boundsOf(
      ctx.root,
      others.map((n) => n.id),
    ),
  );
}

function startResize(ctx: PointerContext, handle: Handle, p: Pt): void {
  const id = ctx.editor.selection[0];
  const n = id === undefined ? undefined : findNode(ctx.root, id);
  const size = n && sizeOf(n);
  if (!n || !size || n.locked) return;
  ctx.begin();
  const box = { x: n.transform.x, y: n.transform.y, ...size };
  const global = globalBounds(ctx.root, n.id) ?? box;
  const offset = { x: global.x - box.x, y: global.y - box.y };
  const targets = targetsExcept(ctx, [n.id]);
  ctx.setDrag({ kind: "resize", id: n.id, handle, box, origin: p, offset, targets, guides: [] });
}

function startMove(ctx: PointerContext, ids: string[], start: Pt, pick?: string): void {
  const { root } = ctx;
  const orig = new Map<string, Pt>();
  for (const id of ids) {
    const n = findNode(root, id);
    if (n && !n.locked) orig.set(id, { x: n.transform.x, y: n.transform.y });
  }
  ctx.begin();
  const box = unionBox(boundsOf(root, orig.keys()));
  const targets = targetsExcept(ctx, ids);
  ctx.setDrag({ kind: "move", start, orig, moved: false, box, targets, guides: [], pick });
}

/** Ctrl/Cmd-click: selects the next layer down under the pointer, cycling to the top. */
function selectBelow(ctx: PointerContext, p: Pt): void {
  const frames = frameIds(ctx.template, ctx.editor.side, ctx.root);
  const id = nextBelow(ctx.root, ctx.editor.selection, p, frames, undrawn(ctx));
  ctx.editor.select(id ? [id] : []);
  if (id) startMove(ctx, [id], p);
}

function startSelect(ctx: PointerContext, e: PointerInput): void {
  const { editor, root } = ctx;
  if (e.ctrlKey || e.metaKey) return selectBelow(ctx, e.p);
  const deep = e.detail >= 2;
  const target = pickTarget(ctx, hitChain(e.target), deep);
  // A press inside the selection drags it even when another layer is drawn on top;
  // a plain click there still picks the layer under the pointer.
  if (!e.shiftKey && !deep && onSelection(root, editor.selection, e.p)) {
    const pick = target && !editor.selection.includes(target) ? target : undefined;
    if (target) pickSpace(ctx, target, e);
    startMove(ctx, editor.selection, e.p, pick);
    return;
  }
  if (!target) {
    ctx.setDrag({ kind: "marquee", start: e.p, current: e.p, additive: e.shiftKey });
    if (!e.shiftKey) editor.select([]);
    return;
  }
  if (e.shiftKey) {
    editor.toggle(target);
    return;
  }
  pickSpace(ctx, target, e);
  const ids = editor.selection.includes(target) ? editor.selection : [target];
  if (ids !== editor.selection) editor.select(ids);
  startMove(ctx, ids, e.p);
}

export function pointerDown(ctx: PointerContext, e: PointerInput): void {
  const { tool, pan } = ctx.editor;
  if (e.button === 1 || tool === "hand" || ctx.spaceHeld) {
    ctx.setDrag({ kind: "pan", startScreen: { x: e.clientX, y: e.clientY }, pan });
    return;
  }
  if (e.button !== 0 || startTrackPoint(ctx, e) || startMotion(ctx, e)) return;
  const handle = e.target instanceof Element ? e.target.getAttribute("data-handle") : null;
  if (handle && ctx.editor.selection.length === 1) startResize(ctx, handle as Handle, e.p);
  else if (handle) return;
  else if (tool === "image") ctx.onPlaceImage(e.p);
  else if (isMapTool(tool)) startPaint(ctx, e);
  else if (tool !== "select") ctx.setDrag({ kind: "create", tool, start: e.p, current: e.p });
  else startSelect(ctx, e);
}

function snapper(ctx: PointerContext, free: boolean) {
  return (v: number) => (free ? v : snap(v, ctx.editor.snap));
}

const snappedAxes = (guides: SnapGuide[]) => ({
  x: guides.some((g) => g.axis === "x"),
  y: guides.some((g) => g.axis === "y"),
});

/** Moves the dragged nodes by exactly (dx, dy) from where the drag began. */
function moveExactly(ctx: PointerContext, drag: MoveDrag, dx: number, dy: number) {
  ctx.update((d) => {
    const r = withRoot(ctx, d);
    for (const [id, o] of drag.orig) {
      const n = findNode(r, id);
      if (!n) continue;
      n.transform.x = o.x + dx;
      n.transform.y = o.y + dy;
    }
  });
}

/** With "snap to cells" on, puts the moved box's centre on a map cell; false when none is beneath. */
function snapToCell(ctx: PointerContext, drag: MoveDrag, moved: Box, delta: Pt): boolean {
  const shift = ctx.editor.snapToCells
    ? cellSnapShift(ctx.root, moved, [...drag.orig.keys()])
    : undefined;
  if (!shift) return false;
  ctx.setDrag({ ...drag, moved: true, guides: [] });
  moveExactly(ctx, drag, delta.x + shift.x, delta.y + shift.y);
  return true;
}

function dragMove(ctx: PointerContext, drag: Extract<Drag, { kind: "move" }>, e: PointerInput) {
  const dx = e.p.x - drag.start.x;
  const dy = e.p.y - drag.start.y;
  if (!drag.moved && Math.hypot(dx, dy) * ctx.editor.zoom < DRAG_THRESHOLD_PX) return;
  const moved = drag.box && { ...drag.box, x: drag.box.x + dx, y: drag.box.y + dy };
  if (moved && !e.altKey && snapToCell(ctx, drag, moved, { x: dx, y: dy })) return;
  const smart =
    moved && !e.altKey ? snapMove(moved, drag.targets, SNAP_PX / ctx.editor.zoom) : undefined;
  const guides = smart?.guides ?? [];
  ctx.setDrag({ ...drag, moved: true, guides });
  const hit = snappedAxes(guides);
  const sdx = smart && moved ? smart.box.x - moved.x + dx : dx;
  const sdy = smart && moved ? smart.box.y - moved.y + dy : dy;
  const s = snapper(ctx, e.altKey);
  ctx.update((d) => {
    const r = withRoot(ctx, d);
    for (const [id, o] of drag.orig) {
      const n = findNode(r, id);
      if (!n) continue;
      n.transform.x = hit.x ? o.x + sdx : s(o.x + dx);
      n.transform.y = hit.y ? o.y + sdy : s(o.y + dy);
    }
  });
}

function dragResize(ctx: PointerContext, drag: Extract<Drag, { kind: "resize" }>, e: PointerInput) {
  const raw = resizeBox(drag.box, drag.handle, e.p.x - drag.origin.x, e.p.y - drag.origin.y);
  const { offset } = drag;
  const smart = e.altKey
    ? undefined
    : snapResize(
        { ...raw, x: raw.x + offset.x, y: raw.y + offset.y },
        drag.handle,
        drag.targets,
        SNAP_PX / ctx.editor.zoom,
      );
  const guides = smart?.guides ?? [];
  ctx.setDrag({ ...drag, guides });
  const b = smart ? { ...smart.box, x: smart.box.x - offset.x, y: smart.box.y - offset.y } : raw;
  const hit = snappedAxes(guides);
  const s = snapper(ctx, e.altKey);
  const pick = (v: number, exact: boolean) => (exact ? v : s(v));
  ctx.update((d) => {
    const n = findNode(withRoot(ctx, d), drag.id);
    if (!n) return;
    n.transform.x = pick(b.x, hit.x);
    n.transform.y = pick(b.y, hit.y);
    applySize(n, Math.max(0.5, pick(b.w, hit.x)), Math.max(0.5, pick(b.h, hit.y)));
  });
}

export function pointerMove(ctx: PointerContext, e: PointerInput): void {
  const { drag } = ctx;
  const { zoom } = ctx.editor;
  switch (drag?.kind) {
    case "pan":
      ctx.editor.setView(zoom, {
        x: drag.pan.x - (e.clientX - drag.startScreen.x) / zoom,
        y: drag.pan.y - (e.clientY - drag.startScreen.y) / zoom,
      });
      break;
    case "move":
      dragMove(ctx, drag, e);
      break;
    case "resize":
      dragResize(ctx, drag, e);
      break;
    case "paint":
      dragPaint(ctx, drag, e);
      break;
    case "trackPoint":
      dragTrackPoint(ctx, drag, e);
      break;
    case "motion":
      dragMotion(ctx, drag, e);
      break;
    case "create":
    case "marquee":
      ctx.setDrag({ ...drag, current: e.p });
      break;
    default:
      break;
  }
}

function finishCreate(ctx: PointerContext, drag: Extract<Drag, { kind: "create" }>) {
  const { zoom, snap: step, side } = ctx.editor;
  const b = normBox(drag.start, drag.current);
  const clicked = b.w * zoom < CLICK_BOX_PX && b.h * zoom < CLICK_BOX_PX;
  const h = drag.tool === "text" ? DEFAULT_SIZE.textH : DEFAULT_SIZE.h;
  const box = clicked
    ? { x: snap(b.x, step), y: snap(b.y, step), w: DEFAULT_SIZE.w, h }
    : snapBox(b, step);
  const node = makeNode(drag.tool, box, ctx.lang);
  if (!node) return;
  ctx.update((d) => {
    const c = getTemplate(d, ctx.templateId)!;
    if (side === "back" && !c.back) return;
    addNodes(c, side, [node], undefined, usePlyEditor.getState().active);
  });
  ctx.editor.select([node.id]);
  ctx.editor.setTool("select");
}

function finishMarquee(ctx: PointerContext, drag: Extract<Drag, { kind: "marquee" }>) {
  const m = normBox(drag.start, drag.current);
  if (m.w <= 0.5 && m.h <= 0.5) return;
  const { root, editor } = ctx;
  const hits = shownElements(ctx)
    .filter((n) => n.visible && !n.locked && boxesIntersect(globalBounds(root, n.id)!, m))
    .map((n) => n.id);
  editor.select(drag.additive ? [...new Set([...editor.selection, ...hits])] : hits);
}

/** Drags that edit the document as one undo step. */
const EDITS = new Set<Drag["kind"]>(["move", "resize", "paint", "trackPoint"]);

export function pointerUp(ctx: PointerContext): void {
  const { drag } = ctx;
  if (drag && EDITS.has(drag.kind)) ctx.commit();
  if (drag?.kind === "move" && !drag.moved && drag.pick) ctx.editor.select([drag.pick]);
  if (drag?.kind === "create") finishCreate(ctx, drag);
  if (drag?.kind === "marquee") finishMarquee(ctx, drag);
  ctx.setDrag(null);
}

export function cursorFor(drag: Drag | null, tool: Tool, spaceHeld: boolean): string {
  if (drag?.kind === "pan") return "grabbing";
  if (tool === "hand" || spaceHeld) return "grab";
  return tool === "select" ? "default" : "crosshair";
}
