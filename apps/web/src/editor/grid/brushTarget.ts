import { walk, type GridNode, type GroupNode } from "@ttb/core";
import type { Pt } from "../canvas/geometry";
import { gridAt } from "./brush";

/** Visible, unlocked grids of a side, in layer order. */
function paintableGrids(root: GroupNode): GridNode[] {
  const grids: GridNode[] = [];
  walk(root, (n) => {
    if (n.type === "grid" && n.visible && !n.locked) grids.push(n);
  });
  return grids;
}

/**
 * The grid the map tools work on, as the tool bar names it: the one under
 * the pointer, else the selected one, else the side's only grid.
 */
export function brushTarget(
  root: GroupNode,
  selection: readonly string[],
  cursor: Pt | null,
): GridNode | undefined {
  const hovered = cursor ? gridAt(root, cursor)?.grid : undefined;
  if (hovered) return hovered;
  const grids = paintableGrids(root);
  return grids.find((g) => selection.includes(g.id)) ?? (grids.length === 1 ? grids[0] : undefined);
}
