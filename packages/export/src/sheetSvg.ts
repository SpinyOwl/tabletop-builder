import { h, num, type SvgEl } from "@ttb/render-svg";
import type { Sheet } from "./imposition";
import { assemblyOverlay, type AssemblyText } from "./boardAssembly";
import { cropMarks } from "./marks";
import { tileMarks } from "./tileMarks";

export interface SheetOptions {
  cropMarks: boolean;
  /** Prefix for the sheet's own <defs> ids. */
  idPrefix?: string;
  /** Title and steps of an assembly page. */
  assemblyText?: AssemblyText | undefined;
  /** Piece codes by placement ("12·2"), printed in the bleed under each piece. */
  codes?: readonly (string | undefined)[] | undefined;
}

const CODE_SIZE = 1.6;

/** A piece's code at its bottom-left corner, in the bleed just outside the trim. */
function pieceCodes(sheet: Sheet, codes: readonly (string | undefined)[]): SvgEl[] {
  const room = sheet.bleed;
  if (room < CODE_SIZE || sheet.tile || sheet.assembly) return [];
  return sheet.placements.flatMap((p, i) => {
    const code = codes[i];
    if (!code) return [];
    const attrs = {
      x: num(p.x + 1),
      y: num(p.y + sheet.trim.height + CODE_SIZE),
      "font-family": "Noto Sans, sans-serif",
      "font-size": CODE_SIZE,
      fill: "#6b6b76",
    };
    return [h("text", attrs, code)];
  });
}

/**
 * A card drawn on the sheet: the card's own SVG (from renderTemplateSvg,
 * user units mm, origin at the trim corner) moved to its place and clipped
 * to its trim plus the sheet bleed, so neighbours never overlap; a tile is
 * clipped to its region of the template.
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
    {
      transform: `translate(${num(x)} ${num(y)})${sheet.assembly ? ` scale(${num(sheet.assembly.scale)})` : ""}`,
    },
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
    ...pieceCodes(sheet, options.codes ?? []),
    ...overlays(sheet, options, prefix),
  );
}

/** Crop marks, tile marks or the assembly map, whichever the sheet takes. */
function overlays(sheet: Sheet, options: SheetOptions, prefix: string): SvgEl[] {
  if (sheet.assembly) return [assemblyOverlay(sheet, options.assemblyText)];
  const out: SvgEl[] = [];
  if (sheet.tile?.marks) out.push(tileMarks(sheet, sheet.tile, prefix));
  if (options.cropMarks && !sheet.packed && sheet.placements.length > 0) out.push(cropMarks(sheet));
  return out;
}
