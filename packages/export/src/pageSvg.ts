import { cardContext, renderComponentSvg, type RenderContext, type SvgEl } from "@ttb/render-svg";
import type { Page } from "./duplex";
import type { ExportCard } from "./plan";
import { sheetSvg } from "./sheetSvg";

/** A card's art for one side of the paper; no back → blank cell. */
function cardArt(
  card: ExportCard,
  page: Page,
  base: RenderContext,
  prefix: string,
): SvgEl | undefined {
  const ctx = cardContext({ ...base, idPrefix: prefix }, card.scope);
  if (page.side === "front") return renderComponentSvg(card.component, "face", ctx);
  return card.back && renderComponentSvg(card.back.component, card.back.side, ctx);
}

/**
 * One page of an export as SVG: `cards` are the items the sheet was laid
 * out from, `base` a print render context (target, variant, fonts, assets).
 * `pageIndex` keeps <defs> ids unique when pages share a document.
 */
export function pageSvg(
  page: Page,
  cards: readonly ExportCard[],
  base: RenderContext,
  options: { cropMarks: boolean; pageIndex: number },
): SvgEl {
  const prefix = `${base.idPrefix}p${options.pageIndex}_`;
  const arts = page.sheet.placements.map((p, i) =>
    cardArt(cards[p.item]!, page, base, `${prefix}c${i}_`),
  );
  return sheetSvg(page.sheet, arts, { cropMarks: options.cropMarks, idPrefix: prefix });
}
