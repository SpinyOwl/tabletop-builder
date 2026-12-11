import type { GroupNode } from "@ttb/core";
import { cellCentreIn, gridAt } from "../grid/brush";
import { cellName } from "../grid/readout";
import type { Pt } from "./geometry";
import { CanvasTag } from "./Overlays";

/** Screen pixels between the hovered cell's centre and its tag. */
const LIFT_PX = 26;

/** The hovered map cell's coordinate, shown while a map tool is active. */
export function CellTip({ root, at, px }: { root: GroupNode; at: Pt | null; px: number }) {
  const hit = at ? gridAt(root, at) : undefined;
  if (!hit) return null;
  const c = cellCentreIn(root, hit);
  return <CanvasTag text={cellName(hit)} x={c.x} y={c.y - LIFT_PX * px} px={px} />;
}
