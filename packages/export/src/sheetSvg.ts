import { h, num, type SvgEl } from "@ttb/render-svg";
import type { Sheet } from "./imposition";
import { cropMarks } from "./marks";

export interface SheetOptions {
  cropMarks: boolean;
  /** Prefix for the sheet's own <defs> ids. */
  idPrefix?: string;
}

/**
 * A card drawn on the sheet: the card's own SVG (from renderComponentSvg,
 * user units mm, origin at the trim corner) moved to its place and clipped
 * to its trim plus the sheet bleed, so neighbours never overlap; a tile is
 * clipped to its region of the component.
 */
function placedCard(art: SvgEl, sheet: Sheet, index: number, prefix: string): SvgEl {
  const { x, y } = sheet.placements[index]!;
  const { trim, bleed } = sheet;
  const clipId = `${prefix}cell${index}`;
  const cell: Record<string, number> = sheet.tile
    ? { ...sheet.tile.region }
    : {
        x: -bleed,
        y: -bleed,
        width: trim.width + 2 * bleed,
        height: trim.height + 2 * bleed,
      };
  return h(
    "g",
    { transform: `translate(${num(x)} ${num(y)})` },
    h("defs", {}, h("clipPath", { id: clipId }, h("rect", cell))),
    h("g", { "clip-path": `url(#${clipId})` }, ...art.children),
  );
}

/**
 * One printed page as SVG in millimetres: every card art in its place
 * (`arts[i]` belongs to `sheet.placements[i]`; undefined leaves the cell
 * blank) and, if asked, crop marks. The same markup feeds the preview,
 * the PDF and the PNG.
 */
export function sheetSvg(
  sheet: Sheet,
  arts: readonly (SvgEl | undefined)[],
  options: SheetOptions,
): SvgEl {
  const prefix = options.idPrefix ?? "";
  const { width, height } = sheet.paper;
  const cards = arts.flatMap((art, i) => (art ? [placedCard(art, sheet, i, prefix)] : []));
  return h(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      width: `${num(width)}mm`,
      height: `${num(height)}mm`,
      viewBox: `0 0 ${num(width)} ${num(height)}`,
    },
    h("rect", { x: 0, y: 0, width, height, fill: "#fff" }),
    ...cards,
    options.cropMarks && sheet.placements.length > 0 ? cropMarks(sheet) : null,
  );
}
