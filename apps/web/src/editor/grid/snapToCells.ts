import type { GroupNode } from "@ttb/core";
import type { Box, Pt } from "../canvas/geometry";
import { cellCentreIn, gridAt } from "./brush";

/** Shift that puts the box's centre on the centre of the grid cell beneath it, if any. */
export function cellSnapShift(
  root: GroupNode,
  box: Box,
  moving: readonly string[],
): Pt | undefined {
  const centre = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  const hit = gridAt(root, centre, moving);
  if (!hit) return undefined;
  const target = cellCentreIn(root, hit);
  return { x: target.x - centre.x, y: target.y - centre.y };
}
