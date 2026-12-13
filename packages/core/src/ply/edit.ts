import { createGroup, newId } from "../model/factory";
import { MATERIAL_THICKNESS, PlySchema, type Ply } from "../model/ply";
import type { Node } from "../model/node";
import type { Template } from "../model/template";
import { findParent, nextNumberedName, removeNode } from "../model/tree";
import { isLayered, plyOf, plyStack, stackLayer } from "./stack";

/** Thrown when a layer edit would break the stack, e.g. deleting the only layer. */
export class PlyEditError extends Error {
  constructor(readonly reason: "lastPly" | "unknownPly") {
    super(`Layer edit refused: ${reason}`);
  }
}

/** Default name of the layer that takes the elements of an unlayered template. */
export const BASE_PLY_NAME = "Base";

function newPly(template: Template, name: string, groupId: string): Ply {
  const taken = new Set(template.plies.map((p) => p.name));
  const unique = taken.has(name) ? nextNumberedName(name, taken) : name;
  return PlySchema.parse({ id: newId("ply"), name: unique, node: groupId }) as Ply;
}

/**
 * Turns an unlayered template into one explicit layer holding all of its
 * elements. Does nothing when the template is layered already.
 */
export function ensureLayered(template: Template, baseName = BASE_PLY_NAME): void {
  if (isLayered(template)) return;
  const group = createGroup(template.face.children, baseName);
  template.face.children = [group];
  template.plies.push(newPly(template, baseName, group.id));
}

/** Where a new layer goes: above or below a layer, or at the top of the stack. */
export interface PlyPlace {
  name: string;
  /** Neighbour layer; absent = top of the stack. */
  next?: string | undefined;
  side?: "above" | "below" | undefined;
}

/** Adds an empty layer and returns its id; an unlayered template is wrapped first. */
export function addPly(template: Template, place: PlyPlace, baseName?: string): string {
  ensureLayered(template, baseName);
  const group = createGroup([], place.name);
  const ply = newPly(template, place.name, group.id);
  const at = place.next ? stackLayer(template, place.next) : undefined;
  const index = at ? template.face.children.indexOf(at.group) : template.face.children.length;
  const offset = at && place.side === "below" ? 0 : at ? 1 : 0;
  template.face.children.splice(index + offset, 0, group);
  template.plies.push(ply);
  return ply.id;
}

/**
 * Deletes a layer. Its elements move onto the layer below (or above for
 * the bottom one) unless `dropElements`; its parts go with them or away.
 */
export function removePly(template: Template, plyId: string, dropElements = false): void {
  const stack = plyStack(template);
  const i = stack.findIndex((l) => l.ply.id === plyId);
  const layer = stack[i];
  if (!layer) throw new PlyEditError("unknownPly");
  if (stack.length === 1) throw new PlyEditError("lastPly");
  const target = stack[i === 0 ? 1 : i - 1]!;
  removeNode(template.face, layer.group.id);
  template.plies = template.plies.filter((p) => p.id !== plyId);
  if (dropElements) {
    dropParts(template, layer.group.children);
    return;
  }
  shiftNodes(layer.group.children, layer.group.transform, target.group.transform);
  if (i === 0) target.group.children.unshift(...layer.group.children);
  else target.group.children.push(...layer.group.children);
}

/** Keeps nodes where they sit on the card as they move from a group offset by `from` to one offset by `to`. */
function shiftNodes(nodes: readonly Node[], from: Offset, to: Offset): void {
  for (const node of nodes) {
    node.transform.x += from.x - to.x;
    node.transform.y += from.y - to.y;
  }
}

interface Offset {
  x: number;
  y: number;
}

/** Forgets parts and joints of deleted elements. */
function dropParts(template: Template, removed: Node[]): void {
  const gone = new Set<string>();
  const visit = (n: Node) => {
    gone.add(n.id);
    if (n.type === "group") n.children.forEach(visit);
    if (n.type === "repeat") visit(n.child);
  };
  removed.forEach(visit);
  for (const p of template.parts) p.nodes = p.nodes.filter((id) => !gone.has(id));
  const empty = new Set(template.parts.filter((p) => !p.nodes.length).map((p) => p.id));
  template.parts = template.parts.filter((p) => !empty.has(p.id));
  template.joints = template.joints.filter((j) => !empty.has(j.part));
}

/** Moves a layer up (+1) or down (−1) in the stack; returns whether it moved. */
export function movePly(template: Template, plyId: string, delta: number): boolean {
  const stack = plyStack(template);
  const i = stack.findIndex((l) => l.ply.id === plyId);
  const other = stack[i + delta];
  if (i < 0 || !other || Math.abs(delta) !== 1) return false;
  const children = template.face.children;
  const a = children.indexOf(stack[i]!.group);
  const b = children.indexOf(other.group);
  [children[a], children[b]] = [children[b]!, children[a]!];
  return true;
}

/** Sum of the offsets of a node's ancestors below the face; rotation and scale are ignored. */
function ancestorOffset(template: Template, id: string): Offset {
  let x = 0;
  let y = 0;
  let at = findParent(template.face, id);
  while (at && at.parent !== template.face) {
    x += at.parent.transform.x;
    y += at.parent.transform.y;
    at = findParent(template.face, at.parent.id);
  }
  return { x, y };
}

/**
 * Moves elements onto a layer, on top of what it holds, keeping their
 * order and where they sit on the card (offsets of groups they leave are
 * added to their own, the target layer's offset taken off).
 */
export function moveToPly(template: Template, nodeIds: readonly string[], plyId: string): void {
  const target = stackLayer(template, plyId);
  if (!target) throw new PlyEditError("unknownPly");
  const moving = nodeIds.filter((id) => id !== target.group.id && findParent(template.face, id));
  const nodes = moving.flatMap((id) => {
    const offset = ancestorOffset(template, id);
    const node = removeNode(template.face, id);
    if (!node) return [];
    shiftNodes([node], offset, target.group.transform);
    return [node];
  });
  target.group.children.push(...nodes);
}

/**
 * Puts elements on a new layer right above (or below) the layer of the
 * first one; returns the new layer's id. An unlayered template is wrapped
 * first, into a layer named `baseName`.
 */
export function moveToNewPly(
  template: Template,
  nodeIds: readonly string[],
  place: Omit<PlyPlace, "next">,
  baseName?: string,
): string {
  ensureLayered(template, baseName);
  const first = nodeIds[0];
  const from = first ? plyOf(template, first) : undefined;
  const id = addPly(template, { ...place, next: from?.id, side: place.side ?? "above" });
  moveToPly(template, nodeIds, id);
  return id;
}

/** Changes a layer's own fields; a new material resets the thickness to its usual value. */
export function updatePly(
  template: Template,
  plyId: string,
  patch: Partial<Omit<Ply, "id" | "node">>,
): void {
  const ply = template.plies.find((p) => p.id === plyId);
  if (!ply) throw new PlyEditError("unknownPly");
  const thickness =
    patch.material && patch.thickness === undefined
      ? { thickness: MATERIAL_THICKNESS[patch.material] }
      : {};
  Object.assign(ply, patch, thickness);
  const group = stackLayer(template, plyId)?.group;
  if (group && patch.name) group.name = patch.name;
}
