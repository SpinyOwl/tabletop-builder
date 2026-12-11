import { nodePivot, type GroupNode, type Node } from "@ttb/core";
import { ancestorOffset } from "../commands";
import type { Pt } from "./geometry";

const rotation = (t: Node["transform"], sign: 1 | -1) => {
  const a = (sign * t.rotate * Math.PI) / 180;
  return (x: number, y: number): Pt => ({
    x: x * Math.cos(a) - y * Math.sin(a),
    y: x * Math.sin(a) + y * Math.cos(a),
  });
};

/** Component point → a node's own coordinates (group rotation ignored, as elsewhere in the editor). */
export function toNodeSpace(root: GroupNode, node: Node, p: Pt): Pt {
  const o = ancestorOffset(root, node.id);
  const t = node.transform;
  const pivot = nodePivot(node);
  const r = rotation(t, -1)(p.x - o.x - t.x - pivot.x, p.y - o.y - t.y - pivot.y);
  return { x: r.x / t.scaleX + pivot.x, y: r.y / t.scaleY + pivot.y };
}

/** A node's own point → component coordinates; inverse of toNodeSpace. */
export function fromNodeSpace(root: GroupNode, node: Node, p: Pt): Pt {
  const o = ancestorOffset(root, node.id);
  const t = node.transform;
  const pivot = nodePivot(node);
  const r = rotation(t, 1)((p.x - pivot.x) * t.scaleX, (p.y - pivot.y) * t.scaleY);
  return { x: r.x + pivot.x + t.x + o.x, y: r.y + pivot.y + t.y + o.y };
}
