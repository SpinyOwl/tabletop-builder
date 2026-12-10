import { toSvgString } from "@ttb/render-svg";
import type { WrittenFile } from "./bundle";
import { sheetCuts } from "./cutlines";
import { cutSheetSvg } from "./cutSvg";
import { cutDxf } from "./dxf";
import type { Sheet } from "./imposition";
import type { ExportCard } from "./plan";

const encoder = new TextEncoder();

/**
 * A `.cut.svg` and a `.cut.dxf` per sheet, named `<path>-01.cut.svg` and so
 * on (no number for a single sheet); sheets without cut lines are skipped.
 */
export function cutFiles(
  sheets: readonly Sheet[],
  cards: readonly ExportCard[],
  path: string,
): WrittenFile[] {
  const many = sheets.length > 1;
  return sheets.flatMap((sheet, i) => {
    const lines = sheetCuts(sheet, cards);
    if (!lines.length) return [];
    const name = many ? `${path}-${String(i + 1).padStart(2, "0")}` : path;
    return [
      {
        path: `${name}.cut.svg`,
        bytes: encoder.encode(toSvgString(cutSheetSvg(lines, sheet.paper))),
      },
      { path: `${name}.cut.dxf`, bytes: encoder.encode(cutDxf(lines, sheet.paper)) },
    ];
  });
}
