import { isRectShape, outlinePath } from "@ttb/core";
import type { ExportCard, Sheet } from "@ttb/export";
import { h, num, type SvgEl } from "@ttb/render-svg";

/** Preview-only cut line colour: never printed, so it may be loud. */
const CUT_COLOUR = "#e0369a";
/** 0.5 pt. */
const CUT_WIDTH = 0.18;

/**
 * The trim outline of every shaped piece on the sheet (circles, hexes, paths),
 * drawn where it is cut. Rectangles are left to the crop marks; tiles and the
 * assembly page have no shaped cut.
 */
export function cutOutlines(sheet: Sheet, cards: readonly ExportCard[]): SvgEl | undefined {
  if (sheet.tile || sheet.assembly) return undefined;
  const paths = sheet.placements.flatMap(({ item, x, y }) => {
    const component = cards[item]?.component;
    if (!component || isRectShape(component.shape)) return [];
    return [h("path", { d: outlinePath(component), transform: `translate(${num(x)} ${num(y)})` })];
  });
  if (paths.length === 0) return undefined;
  return h(
    "g",
    { fill: "none", stroke: CUT_COLOUR, "stroke-width": CUT_WIDTH, "data-cut": "" },
    ...paths,
  );
}
