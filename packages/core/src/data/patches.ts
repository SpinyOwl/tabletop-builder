import type { Template } from "../model/template";
import type { Node, NodePatch } from "../model/node";
import { findNode } from "../model/tree";
import { syncOutlineLayers } from "../shape/outlineLayers";
import { applyStructure, diffStructure, isStructuralKey } from "./structure";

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
    if (isStructuralKey(path)) continue;
    setPath(node as unknown as Record<string, unknown>, path, value);
  }
}

/**
 * Applies node patches (node id → property path → value, plus the structural
 * `$node`/`$at`/`$deleted` keys) to a copy of the template's sides.
 * Property patches for nodes that no longer exist are skipped.
 */
export function withPatches(
  template: Template,
  patches: Readonly<Record<string, NodePatch>>,
): Template {
  if (Object.keys(patches).length === 0) return template;
  const out = cloneJson(template);
  applyStructure(out, patches);
  for (const [id, patch] of Object.entries(patches)) {
    const node = findNode(out.face, id) ?? (out.back && findNode(out.back, id));
    if (node) patchNode(node, patch);
  }
  // A patched or added outline layer keeps only its offset; its path follows from it.
  syncOutlineLayers(out);
  return out;
}

type Plain = Record<string, unknown>;
const isPlain = (v: unknown): v is Plain =>
  v !== null && typeof v === "object" && !Array.isArray(v);
/** Node keys a card edit never changes: identity and structure. */
const FIXED = new Set(["id", "type", "children"]);

function diffInto(out: NodePatch, before: unknown, after: unknown, path: string): void {
  if (isPlain(before) && isPlain(after)) {
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (path === "" && FIXED.has(key)) continue;
      diffInto(out, before[key], after[key], path ? `${path}.${key}` : key);
    }
    return;
  }
  if (JSON.stringify(before) !== JSON.stringify(after)) out[path] = after ?? null;
}

/** Property paths of a node whose values differ from the template's node. */
export function nodePatch(template: Node, edited: Node): NodePatch {
  const out: NodePatch = {};
  diffInto(out, template, edited, "");
  return out;
}

/**
 * The patches that turn the template into the edited copy: changed
 * properties of nodes both have, plus added, moved and deleted layers;
 * the inverse of withPatches.
 */
export function diffPatches(template: Template, edited: Template): Record<string, NodePatch> {
  const out: Record<string, NodePatch> = {};
  const visit = (node: Node) => {
    const original =
      findNode(template.face, node.id) ?? (template.back && findNode(template.back, node.id));
    if (original) {
      const patch = nodePatch(original, node);
      if (Object.keys(patch).length) out[node.id] = patch;
    }
    if (node.type === "group") node.children.forEach(visit);
  };
  visit(edited.face);
  if (edited.back) visit(edited.back);
  diffStructure(template, edited, out);
  return out;
}
