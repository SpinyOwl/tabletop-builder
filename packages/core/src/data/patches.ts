import type { Component } from "../model/component";
import type { Node, NodePatch } from "../model/node";
import { findNode } from "../model/tree";

/** Deep copy of plain JSON data (documents hold no functions, dates or cycles). */
export function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Sets `a.b.c` on an object, creating plain objects on the way. */
function setPath(target: Record<string, unknown>, path: string, value: unknown): void {
  const keys = path.split(".");
  const last = keys.pop()!;
  let at = target;
  for (const key of keys) {
    const next = at[key];
    at[key] = next !== null && typeof next === "object" ? next : {};
    at = at[key] as Record<string, unknown>;
  }
  at[last] = value;
}

function patchNode(node: Node, patch: NodePatch): void {
  for (const [path, value] of Object.entries(patch)) {
    setPath(node as unknown as Record<string, unknown>, path, value);
  }
}

/**
 * Applies node patches (node id → property path → value) to a copy of the
 * component's sides. Patches for nodes that no longer exist are skipped.
 */
export function withPatches(
  component: Component,
  patches: Readonly<Record<string, NodePatch>>,
): Component {
  if (Object.keys(patches).length === 0) return component;
  const out = cloneJson(component);
  for (const [id, patch] of Object.entries(patches)) {
    const node = findNode(out.face, id) ?? (out.back && findNode(out.back, id));
    if (node) patchNode(node, patch);
  }
  return out;
}
