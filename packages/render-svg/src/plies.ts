import { outlinePath, plyStack, type Template } from "@ttb/core";
import { h, type SvgEl } from "./el";
import type { Defs } from "./state";

/**
 * How a layered template's physical layers show: the whole stack (the
 * editor may fade all but the active layer and hide some), or one layer
 * alone (isolated in the editor, or cut out as a print piece with bleed).
 */
export type PlyMode =
  | {
      kind: "stack";
      /** Editor: the layer being edited, drawn solid while others are faded. */
      active?: string | undefined;
      /** Opacity of the other layers when `active` is set. */
      fade?: number | undefined;
      /** Layers switched off in the Layers panel. */
      hidden?: readonly string[] | undefined;
    }
  | { kind: "only"; ply: string; bleed?: number | undefined };

/** Per-group instructions of a layered render, keyed by layer group id. */
export interface PlyView {
  hidden: ReadonlySet<string>;
  opacity: ReadonlyMap<string, number>;
  /** Clip outline of layers with their own shape, in face coordinates. */
  clips: ReadonlyMap<string, string>;
}

const DEFAULT_FADE = 0.35;

/** A layer's own outline grown by `offset`; undefined when it uses the template's. */
function plyOutline(template: Template, groupId: string, offset: number): string | undefined {
  const ply = template.plies.find((p) => p.node === groupId);
  return ply?.shape ? outlinePath({ ...template, shape: ply.shape }, offset) : undefined;
}

/** Builds the layer view of a mode; undefined for an unlayered template. */
export function plyView(
  template: Template,
  mode: PlyMode = { kind: "stack" },
): PlyView | undefined {
  const stack = plyStack(template);
  if (!stack.length) return undefined;
  const hidden = new Set<string>();
  const opacity = new Map<string, number>();
  const clips = new Map<string, string>();
  const offset = mode.kind === "only" ? (mode.bleed ?? 0) : 0;
  for (const { ply, group } of stack) {
    const isOff =
      mode.kind === "only" ? ply.id !== mode.ply : (mode.hidden?.includes(ply.id) ?? false);
    if (isOff) hidden.add(group.id);
    if (mode.kind === "stack" && mode.active && mode.active !== ply.id)
      opacity.set(group.id, mode.fade ?? DEFAULT_FADE);
    const clip = plyOutline(template, group.id, offset);
    if (clip) clips.set(group.id, clip);
  }
  return { hidden, opacity, clips };
}

/** Wraps a layer group's drawing in its own outline. */
export function clipToPly(
  el: SvgEl,
  groupId: string,
  view: PlyView,
  defs: Defs,
  idPrefix: string,
): SvgEl {
  const d = view.clips.get(groupId);
  if (!d) return el;
  const id = `${idPrefix}ply_${groupId}`;
  defs.add(h("clipPath", { id }, h("path", { d })));
  return h("g", { "clip-path": `url(#${id})` }, el);
}
