import type { PrintProfile } from "@ttb/core";
import type { Placement, Sheet } from "./imposition";

export type DuplexSettings = PrintProfile["duplex"];

export type Side = "front" | "back";

/** One printed page: a sheet seen from one side. */
export interface Page {
  sheet: Sheet;
  side: Side;
}

/**
 * Whether the paper turns over a vertical edge: long-edge flip on portrait
 * paper, short-edge flip on landscape paper.
 */
function flipsSideways(sheet: Sheet, flip: DuplexSettings["flip"]): boolean {
  const portrait = sheet.paper.height >= sheet.paper.width;
  return (flip === "long") === portrait;
}

/**
 * The sheet of card backs that lands behind `front` after the paper turns
 * over: positions mirrored across the flip edge, then moved by the offset
 * measured on the calibration sheet.
 */
export function backSheet(front: Sheet, duplex: DuplexSettings): Sheet {
  const { paper, trim } = front;
  const sideways = flipsSideways(front, duplex.flip);
  const mirror = (p: Placement): Placement => ({
    ...p,
    x: (sideways ? paper.width - p.x - trim.width : p.x) + duplex.offsetX,
    y: (sideways ? p.y : paper.height - p.y - trim.height) + duplex.offsetY,
  });
  return { ...front, placements: front.placements.map(mirror) };
}

/**
 * Pages in print order. With duplex on, each front sheet is followed by its
 * back sheet; otherwise only fronts are printed. Tiles of a large board and
 * its assembly page have no backs: boards are printed one-sided and glued.
 */
export function printPages(fronts: readonly Sheet[], duplex: DuplexSettings): Page[] {
  return fronts.flatMap((sheet): Page[] =>
    duplex.enabled && !sheet.tile && !sheet.assembly
      ? [
          { sheet, side: "front" },
          { sheet: backSheet(sheet, duplex), side: "back" },
        ]
      : [{ sheet, side: "front" }],
  );
}
