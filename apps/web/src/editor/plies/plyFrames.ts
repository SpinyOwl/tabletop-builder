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

/** Top-level elements of a side: the children of every layer on a layered face. */
export function topElements(template: Template, side: Side, root: GroupNode): Node[] {
  const stack = side === "face" ? plyStack(template) : [];
  return stack.length ? stack.flatMap((l) => l.group.children) : root.children;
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
