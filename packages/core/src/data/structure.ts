import type { Component } from "../model/component";
import { NodeSchema, type GroupNode, type Node, type NodePatch } from "../model/node";
import { findNode, findParent, removeNode, walk } from "../model/tree";

/**
 * Structural keys of a node patch: a layer added in a variant or a card edit
 * (`$node`), moved (`$at`) or deleted (`$deleted`). Other keys are property paths.
 */
export const ADDED = "$node";
export const PLACED = "$at";
export const DELETED = "$deleted";

/** Where a node sits: its group and the sibling it follows (null = first). */
export interface Placement {
  parent: string;
  after: string | null;
}

export const isStructuralKey = (key: string) => key.startsWith("$");

const sides = (c: Component): GroupNode[] => (c.back ? [c.face, c.back] : [c.face]);

function findIn(c: Component, id: string): Node | undefined {
  for (const side of sides(c)) {
    const node = findNode(side, id);
    if (node) return node;
  }
  return undefined;
}

function placementIn(
  c: Component,
  id: string,
  keep?: (id: string) => boolean,
): Placement | undefined {
  for (const side of sides(c)) {
    const at = findParent(side, id);
    if (!at) continue;
    const before = at.parent.children.slice(0, at.index).filter((n) => !keep || keep(n.id));
    return { parent: at.parent.id, after: before.at(-1)?.id ?? null };
  }
  return undefined;
}

function detach(c: Component, id: string): Node | undefined {
  for (const side of sides(c)) {
    const node = removeNode(side, id);
    if (node) return node;
  }
  return undefined;
}

/** Inserts the node at its placement; false while its group or sibling is not there yet. */
function place(c: Component, node: Node, at: Placement, force: boolean): boolean {
  const parent = findIn(c, at.parent);
  const group = parent?.type === "group" ? parent : undefined;
  const index =
    at.after === null ? 0 : (group?.children.findIndex((n) => n.id === at.after) ?? -1) + 1;
  if (group && index > 0 === (at.after !== null)) {
    group.children.splice(index, 0, node);
    return true;
  }
  if (!force) return false;
  (group ?? c.face).children.push(node);
  return true;
}

function addedNode(patch: NodePatch): Node | undefined {
  const parsed = NodeSchema.safeParse(patch[ADDED]);
  return parsed.success ? (parsed.data as Node) : undefined;
}

/**
 * Applies deletions, additions and moves to a component in place. Placements
 * may point at each other, so they run until nothing more fits; the rest go
 * to the end of their group (or of the face when the group is gone).
 */
export function applyStructure(c: Component, patches: Readonly<Record<string, NodePatch>>): void {
  const pending: { node: Node; at: Placement }[] = [];
  for (const [id, patch] of Object.entries(patches)) {
    if (patch[DELETED]) detach(c, id);
    const at = patch[PLACED] as Placement | undefined;
    if (!at) continue;
    const node = findIn(c, id) ? detach(c, id) : addedNode(patch);
    if (node) pending.push({ node, at });
  }
  let left = pending;
  while (left.length) {
    const next = left.filter(({ node, at }) => !place(c, node, at, false));
    if (next.length === left.length) break;
    left = next;
  }
  for (const { node, at } of left) place(c, node, at, true);
}

function idsOf(c: Component): Set<string> {
  const ids = new Set<string>();
  for (const side of sides(c)) walk(side, (n) => void ids.add(n.id));
  return ids;
}

/**
 * Structural differences between a template and its edited copy, added to
 * `out`: top-most added subtrees as `$node`, moved nodes as `$at`, top-most
 * removed nodes as `$deleted`. Order is compared among the nodes both share,
 * so inserting one layer does not mark its neighbours as moved.
 */
export function diffStructure(
  template: Component,
  edited: Component,
  out: Record<string, NodePatch>,
): void {
  const before = idsOf(template);
  const after = idsOf(edited);
  const shared = (id: string) => before.has(id) && after.has(id);
  const entry = (id: string) => (out[id] ??= {});
  for (const side of sides(edited)) {
    walk(side, (node, parent) => {
      if (!parent) return;
      if (!before.has(node.id)) {
        Object.assign(entry(node.id), { [ADDED]: node, [PLACED]: placementIn(edited, node.id) });
        return false;
      }
      const was = placementIn(template, node.id, shared);
      const now = placementIn(edited, node.id, shared);
      if (was && now && (was.parent !== now.parent || was.after !== now.after)) {
        entry(node.id)[PLACED] = placementIn(edited, node.id);
      }
    });
  }
  for (const side of sides(template)) {
    walk(side, (node, parent) => {
      if (!parent || after.has(node.id)) return;
      entry(node.id)[DELETED] = true;
      return false;
    });
  }
}
