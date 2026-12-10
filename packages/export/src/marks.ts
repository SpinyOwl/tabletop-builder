import { h, type SvgEl } from "@ttb/render-svg";
import type { Sheet } from "./imposition";

/** Mark length and its distance from the outermost bleed edge, mm. */
const MARK_LENGTH = 4;
const MARK_OFFSET = 1;
/** 0.25 pt hairline. */
const MARK_WIDTH = 0.088;

const unique = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);

/**
 * Crop marks: short lines on the paper margins in line with every trim
 * edge, kept clear of the cards and their bleed.
 */
export function cropMarks(sheet: Sheet): SvgEl {
  const { trim, bleed, placements, paper } = sheet;
  const xs = unique(placements.flatMap((p) => [p.x, p.x + trim.width]));
  const ys = unique(placements.flatMap((p) => [p.y, p.y + trim.height]));
  const left = Math.min(...xs) - bleed - MARK_OFFSET;
  const right = Math.max(...xs) + bleed + MARK_OFFSET;
  const top = Math.min(...ys) - bleed - MARK_OFFSET;
  const bottom = Math.max(...ys) + bleed + MARK_OFFSET;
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
