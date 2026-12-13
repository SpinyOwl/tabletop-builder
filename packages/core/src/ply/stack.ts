import type { GroupNode, Node } from "../model/node";
import type { Ply } from "../model/ply";
import type { Template } from "../model/template";
import { walk } from "../model/tree";

/** A layer with the face group that holds its elements. */
export interface StackLayer {
  ply: Ply;
  group: GroupNode;
}

/** Whether the template has explicit layers; otherwise the whole face is one. */
export const isLayered = (template: Template): boolean => template.plies.length > 0;

/** The layers in stack order, bottom first, skipping any whose group is missing. */
export function plyStack(template: Template): StackLayer[] {
  const byNode = new Map(template.plies.map((p) => [p.node, p]));
  return template.face.children.flatMap((child) => {
    const ply = byNode.get(child.id);
    return ply && child.type === "group" ? [{ ply, group: child }] : [];
  });
}

/** The bottom layer, whose reverse carries the template's back. */
export function bottomPly(template: Template): Ply | undefined {
  return plyStack(template)[0]?.ply;
}

/** The bottom layer that gets printed: a spacer below it passes the back up. */
export function backPly(template: Template): Ply | undefined {
  return plyStack(template).find((l) => l.ply.print !== "none")?.ply;
}

/** Whether `id` is the node or inside it. */
function contains(node: Node, id: string): boolean {
  let found = false;
  walk(node, (n) => {
    if (found) return false;
    if (n.id === id) found = true;
  });
  return found;
}

/** The layer an element sits on; undefined for an unlayered template or a stray node. */
export function plyOf(template: Template, nodeId: string): Ply | undefined {
  return plyStack(template).find((l) => contains(l.group, nodeId))?.ply;
}

/** The layer by id together with its group. */
export function stackLayer(template: Template, plyId: string): StackLayer | undefined {
  return plyStack(template).find((l) => l.ply.id === plyId);
}
