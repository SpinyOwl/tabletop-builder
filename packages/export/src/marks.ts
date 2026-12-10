import { h, type SvgEl } from "@ttb/render-svg";
import type { Size } from "@ttb/core";
import type { Sheet } from "./imposition";
import type { Tile } from "./tiling";

/** Mark length and its distance from the outermost bleed edge, mm. */
const MARK_LENGTH = 4;
const MARK_OFFSET = 1;
/** 0.25 pt hairline. */
const MARK_WIDTH = 0.088;

const unique = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);

/** The printed area marks stay clear of: left, top, right, bottom on the paper. */
interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Short lines in the margins around `box`, in line with every x and y given. */
function marksAround(xs: number[], ys: number[], box: Box, paper: Size): SvgEl {
  const left = box.left - MARK_OFFSET;
  const right = box.right + MARK_OFFSET;
  const top = box.top - MARK_OFFSET;
  const bottom = box.bottom + MARK_OFFSET;
  const clampX = (x: number) => Math.min(paper.width, Math.max(0, x));
  const clampY = (y: number) => Math.min(paper.height, Math.max(0, y));
  const line = (x1: number, y1: number, x2: number, y2: number) => h("line", { x1, y1, x2, y2 });
  return h(
    "g",
    { stroke: "#000", "stroke-width": MARK_WIDTH, fill: "none" },
    ...xs.flatMap((x) => [
      line(x, clampY(top - MARK_LENGTH), x, top),
      line(x, bottom, x, clampY(bottom + MARK_LENGTH)),
    ]),
    ...ys.flatMap((y) => [
      line(clampX(left - MARK_LENGTH), y, left, y),
      line(right, y, clampX(right + MARK_LENGTH), y),
    ]),
  );
}

/**
 * Where a tile is cut, in component coordinates: at the trim on the component's
 * outer edges, at the tile's own edge inside.
 */
export function tileCuts(tile: Tile, trim: Size) {
  const { region, column, row, columns, rows } = tile;
  return {
    left: column === 0 ? 0 : region.x,
    right: column === columns - 1 ? trim.width : region.x + region.width,
    top: row === 0 ? 0 : region.y,
    bottom: row === rows - 1 ? trim.height : region.y + region.height,
  };
}

/** Crop marks of a tile sheet: at its cut lines, outside the printed piece. */
function tileMarks(sheet: Sheet, tile: Tile): SvgEl {
  const { x, y } = sheet.placements[0]!;
  const cuts = tileCuts(tile, sheet.trim);
  const { region } = tile;
  const box = {
    left: x + region.x,
    top: y + region.y,
    right: x + region.x + region.width,
    bottom: y + region.y + region.height,
  };
  return marksAround(
    [x + cuts.left, x + cuts.right],
    [y + cuts.top, y + cuts.bottom],
    box,
    sheet.paper,
  );
}

/**
 * Crop marks: short lines on the paper margins in line with every trim
 * edge, kept clear of the cards and their bleed.
 */
export function cropMarks(sheet: Sheet): SvgEl {
  if (sheet.tile) return tileMarks(sheet, sheet.tile);
  const { trim, bleed, placements, paper } = sheet;
  const xs = unique(placements.flatMap((p) => [p.x, p.x + trim.width]));
  const ys = unique(placements.flatMap((p) => [p.y, p.y + trim.height]));
  const box = {
    left: Math.min(...xs) - bleed,
    right: Math.max(...xs) + bleed,
    top: Math.min(...ys) - bleed,
    bottom: Math.max(...ys) + bleed,
  };
  return marksAround(xs, ys, box, paper);
}
