import { plyStack, type GroupNode, type Node, type Template } from "@ttb/core";
import type { Side } from "../editorStore";

/**
 * The layer being edited: the chosen one while it exists, else the top
 * layer; undefined for an unlayered template.
 */
export function activePlyOf(template: Template, chosen: string | null): string | undefined {
  const stack = plyStack(template);
  return (stack.find((l) => l.ply.id === chosen) ?? stack[stack.length - 1])?.ply.id;
}

/**
 * Groups the canvas treats as frames rather than elements: the side's root
 * and, on a layered face, every layer group. They are never picked.
 */
export function frameIds(template: Template, side: Side, root: GroupNode): Set<string> {
  const ids = new Set([root.id]);
  if (side === "face") for (const l of plyStack(template)) ids.add(l.group.id);
  return ids;
}

/** Top-level elements of a side: the children of every layer on a layered face, but `skip`. */
export function topElements(
  template: Template,
  side: Side,
  root: GroupNode,
  skip?: ReadonlySet<string>,
): Node[] {
  const stack = side === "face" ? plyStack(template) : [];
  if (!stack.length) return root.children;
  return stack.filter((l) => !skip?.has(l.group.id)).flatMap((l) => l.group.children);
}

/** How the canvas shows the layers (see usePlyRenderContext). */
export interface PlyCanvasView {
  active: string | null;
  hidden: readonly string[];
  solo: boolean;
}

/**
 * Layer groups the canvas does not draw: the switched-off ones, or every
 * layer but the active one in solo mode. A face with one layer draws it all.
 */
export function undrawnLayerGroups(
  template: Template,
  side: Side,
  view: PlyCanvasView,
): Set<string> {
  const stack = side === "face" ? plyStack(template) : [];
  if (stack.length < 2) return new Set();
  const active = activePlyOf(template, view.active);
  const isUndrawn = (id: string) => (view.solo ? id !== active : view.hidden.includes(id));
  return new Set(stack.filter((l) => isUndrawn(l.ply.id)).map((l) => l.group.id));
}

/** Where new elements go when nothing selected says otherwise: the active layer, or the root. */
export function insertionParent(
  template: Template,
  side: Side,
  root: GroupNode,
  chosen: string | null,
): GroupNode {
  if (side !== "face") return root;
  const id = activePlyOf(template, chosen);
  return plyStack(template).find((l) => l.ply.id === id)?.group ?? root;
}
