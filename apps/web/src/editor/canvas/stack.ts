import { walk, type GroupNode } from "@ttb/core";
import { globalBounds } from "../commands";
import type { Box, Pt } from "./geometry";

function contains(b: Box, p: Pt): boolean {
  return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
}

/** Visible, unlocked layers whose bounds contain the point, topmost first. */
export function nodesAt(root: GroupNode, p: Pt): string[] {
  const hits: string[] = [];
  walk(root, (n) => {
    if (n === root) return;
    if (!n.visible || n.locked) return false;
    const b = globalBounds(root, n.id);
    if (b && contains(b, p)) hits.push(n.id);
  });
  return hits.reverse();
}

/** True when the point is inside the bounds of a selected, unlocked layer. */
export function onSelection(root: GroupNode, selection: string[], p: Pt): boolean {
  const under = new Set(nodesAt(root, p));
  return selection.some((id) => under.has(id));
}

/** The layer under the point just below the current pick, wrapping to the top. */
export function nextBelow(root: GroupNode, selection: string[], p: Pt): string | undefined {
  const stack = nodesAt(root, p);
  const current = stack.findIndex((id) => selection.includes(id));
  return stack[(current + 1) % stack.length];
}
