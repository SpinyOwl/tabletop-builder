import {
  cloneWithNewIds,
  createGroup,
  findNode,
  findParent,
  newId,
  nextNumberedName,
  nodeBounds,
  removeNode,
  reorderNode,
  walk,
  type Binding,
  type Template,
  type GroupNode,
  type Node,
  type Project,
} from "@ttb/core";
import type { Side } from "./editorStore";
import { frameIds, insertionParent } from "./plies/plyFrames";

/**
 * Document edits used by the editor. Each runs inside an immer recipe, so
 * mutating the draft is safe and every call becomes an undoable patch set.
 */

export function sideRoot(c: Template, side: Side): GroupNode | undefined {
  return side === "face" ? c.face : c.back;
}

export function getTemplate(p: Project, id: string): Template | undefined {
  return p.templates.find((c) => c.id === id);
}

/**
 * Inserts nodes next to `after` in its group, else on top of the active
 * layer (`ply`, a layered face) or of the side root.
 */
export function addNodes(
  c: Template,
  side: Side,
  nodes: Node[],
  after?: string,
  ply: string | null = null,
): void {
  const root = ensureSide(c, side);
  const at = after ? findParent(root, after) : undefined;
  const frames = frameIds(c, side, root);
  if (at && !frames.has(after!)) at.parent.children.splice(at.index + 1, 0, ...nodes);
  else insertionParent(c, side, root, ply).children.push(...nodes);
}

export function ensureSide(c: Template, side: Side): GroupNode {
  if (side === "back" && !c.back) c.back = createGroup([], "Back");
  return sideRoot(c, side)!;
}

export function deleteNodes(c: Template, side: Side, ids: string[]): void {
  const root = sideRoot(c, side);
  if (!root) return;
  for (const id of ids) {
    if (id === root.id) continue;
    removeNode(root, id);
  }
  // Drop dangling mask references.
  const alive = new Set<string>();
  walk(root, (n) => void alive.add(n.id));
  walk(root, (n) => {
    if (n.mask && !alive.has(n.mask)) n.mask = undefined;
  });
}

/** Smart duplicate: copies shifted by the given offset, names numbered "Slot 2", "Slot 3"… */
export function duplicateNodes(
  c: Template,
  side: Side,
  ids: string[],
  offset = { x: 2, y: 2 },
): string[] {
  const root = sideRoot(c, side);
  if (!root) return [];
  const taken = new Set<string>();
  walk(root, (n) => void (n.name && taken.add(n.name)));
  const created: string[] = [];
  for (const id of ids) {
    const at = findParent(root, id);
    if (!at) continue;
    const source = at.parent.children[at.index]!;
    const copy = cloneWithNewIds(source, () => newId("n"));
    copy.transform.x += offset.x;
    copy.transform.y += offset.y;
    if (source.name) {
      copy.name = nextNumberedName(source.name, taken);
      taken.add(copy.name);
    }
    at.parent.children.splice(at.index + 1, 0, copy);
    created.push(copy.id);
  }
  return created;
}

export function moveNodes(c: Template, side: Side, ids: string[], dx: number, dy: number): void {
  const root = sideRoot(c, side);
  if (!root) return;
  for (const id of topLevelOnly(root, ids)) {
    const n = findNode(root, id);
    if (!n || n.locked) continue;
    n.transform.x += dx;
    n.transform.y += dy;
  }
}

export function reorder(c: Template, side: Side, id: string, delta: number): void {
  const root = sideRoot(c, side);
  if (root) reorderNode(root, id, delta);
}

/** Wraps the selection into a new group placed where the first node was. */
export function groupNodes(c: Template, side: Side, ids: string[]): string | undefined {
  const root = sideRoot(c, side);
  if (!root || ids.length === 0) return undefined;
  const first = findParent(root, ids[0]!);
  if (!first) return undefined;
  const siblings = ids.filter((id) => findParent(root, id)?.parent === first.parent);
  const nodes = first.parent.children.filter((n) => siblings.includes(n.id));
  const index = first.parent.children.findIndex((n) => siblings.includes(n.id));
  first.parent.children = first.parent.children.filter((n) => !siblings.includes(n.id));
  const group = createGroup(nodes, "Group");
  first.parent.children.splice(index, 0, group);
  return group.id;
}

/** Ids whose ancestors are not also in the list (moving a group moves its children). */
export function topLevelOnly(root: GroupNode, ids: string[]): string[] {
  const set = new Set(ids);
  return ids.filter((id) => {
    let inside = false;
    walk(root, (n) => {
      if (inside) return false;
      if (n.id !== id && set.has(n.id) && findNode(n, id)) inside = true;
    });
    return !inside;
  });
}

/** Sum of ancestor translations: maps node-local mm to template mm (rotation of groups ignored). */
export function ancestorOffset(root: GroupNode, id: string): { x: number; y: number } {
  let x = 0;
  let y = 0;
  let current = findParent(root, id);
  while (current && current.parent.id !== root.id) {
    x += current.parent.transform.x;
    y += current.parent.transform.y;
    current = findParent(root, current.parent.id);
  }
  return { x, y };
}

/** Bounds of a node in template coordinates. */
export function globalBounds(root: GroupNode, id: string) {
  const n = findNode(root, id);
  if (!n) return undefined;
  const b = nodeBounds(n);
  const o = ancestorOffset(root, id);
  return { x: b.x + o.x, y: b.y + o.y, w: b.w, h: b.h };
}

/** Sets a value at a dotted path, e.g. "style.fill" or "textStyle.size". */
export function setPath(target: object, path: string, value: unknown): void {
  const keys = path.split(".");
  let obj = target as Record<string, unknown>;
  for (const k of keys.slice(0, -1)) {
    if (typeof obj[k] !== "object" || obj[k] === null) obj[k] = {};
    obj = obj[k] as Record<string, unknown>;
  }
  const last = keys[keys.length - 1]!;
  if (value === undefined) Reflect.deleteProperty(obj, last);
  else obj[last] = value;
}

export function getPath(target: object, path: string): unknown {
  let obj: unknown = target;
  for (const k of path.split(".")) {
    if (typeof obj !== "object" || obj === null) return undefined;
    obj = (obj as Record<string, unknown>)[k];
  }
  return obj;
}

/** Bulk edit: sets the same property on every selected node that has it. */
export function setNodeProp(
  c: Template,
  side: Side,
  ids: string[],
  path: string,
  value: unknown,
): void {
  const root = sideRoot(c, side);
  if (!root) return;
  for (const id of ids) {
    const n = findNode(root, id);
    if (n) setPath(n, path, value);
  }
}

/** Binds a property of every selected node to data, or unbinds it (undefined). */
export function setNodeBinding(
  c: Template,
  side: Side,
  ids: string[],
  prop: string,
  binding: Binding | undefined,
): void {
  const root = sideRoot(c, side);
  if (!root) return;
  for (const id of ids) {
    const n = findNode(root, id);
    if (!n) continue;
    if (binding) n.bind[prop] = binding;
    else Reflect.deleteProperty(n.bind, prop);
  }
}

/**
 * Makes a sibling layer the content a repeat copies; the old content takes the
 * layer's place in the group. Both keep where they are drawn on the template.
 */
export function swapRepeatChild(root: GroupNode, repeatId: string, nodeId: string): void {
  const repeat = findNode(root, repeatId);
  const at = findParent(root, nodeId);
  if (repeat?.type !== "repeat" || !at) return;
  const { x, y } = repeat.transform;
  const layer = at.parent.children[at.index]!;
  const old = repeat.child;
  old.transform.x += x;
  old.transform.y += y;
  layer.transform.x -= x;
  layer.transform.y -= y;
  at.parent.children[at.index] = old;
  repeat.child = layer;
}
