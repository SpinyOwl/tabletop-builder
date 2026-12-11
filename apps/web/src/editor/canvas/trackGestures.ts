import { findNode, trackSpaces, type GroupNode, type TrackNode } from "@ttb/core";
import { movePathPoint, type PointKey } from "../track/trackPath";
import { toNodeSpace } from "./nodeSpace";
import { withRoot, type Drag, type PointerContext, type PointerInput } from "./pointer";

/** The selected custom-path track, if exactly one is selected. */
export function editedTrack(root: GroupNode, selection: string[]): TrackNode | undefined {
  const n = selection.length === 1 ? findNode(root, selection[0]!) : undefined;
  return n?.type === "track" && n.path === "custom" && !n.locked ? n : undefined;
}

export type TrackPointDrag = Extract<Drag, { kind: "trackPoint" }>;

/** Press on a custom track's point or control: starts reshaping its path. */
export function startTrackPoint(ctx: PointerContext, e: PointerInput): boolean {
  const ref = e.target instanceof Element ? e.target.getAttribute("data-track-point") : null;
  const node = editedTrack(ctx.root, ctx.editor.selection);
  if (!ref || !node) return false;
  const [seg, key] = ref.split(":");
  ctx.begin();
  ctx.setDrag({ kind: "trackPoint", id: node.id, seg: Number(seg), key: key as PointKey });
  return true;
}

export function dragTrackPoint(ctx: PointerContext, drag: TrackPointDrag, e: PointerInput): void {
  const node = findNode(ctx.root, drag.id);
  if (node?.type !== "track") return;
  const p = toNodeSpace(ctx.root, node, e.p);
  ctx.update((d) => {
    const n = findNode(withRoot(ctx, d), drag.id);
    if (n?.type === "track") n.d = movePathPoint(n.d, drag.seg, drag.key, p);
  });
}

/** A click on an already selected track opens the space under the pointer in the inspector. */
export function pickSpace(ctx: PointerContext, target: string, e: PointerInput): void {
  const node = ctx.editor.selection.includes(target) ? findNode(ctx.root, target) : undefined;
  if (node?.type !== "track") return ctx.editor.setActiveSpace(null);
  const p = toNodeSpace(ctx.root, node, e.p);
  const space = trackSpaces(node).find((s) => Math.hypot(s.x - p.x, s.y - p.y) <= node.size / 2);
  ctx.editor.setActiveSpace(space ? { trackId: node.id, index: space.index } : null);
}
