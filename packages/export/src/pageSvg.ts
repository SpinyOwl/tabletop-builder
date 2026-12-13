import { cardContext, renderTemplateSvg, type RenderContext, type SvgEl } from "@ttb/render-svg";
import type { Page } from "./duplex";
import { flatCardArt, type Rasterizer } from "./flatArt";
import type { ExportCard } from "./plan";
import type { AssemblyText } from "./boardAssembly";
import { sheetSvg } from "./sheetSvg";

export interface PageOptions {
  cropMarks: boolean;
  /** Keeps <defs> ids unique when pages share a document. */
  pageIndex: number;
  /** Title and steps of an assembly page. */
  assemblyText?: AssemblyText | undefined;
}

type DrawSide<T> = (
  template: ExportCard["template"],
  side: "face" | "back",
  ctx: RenderContext,
) => T;

/** Each placed card's art for the page's side of the paper; no back → undefined. */
function pageArts<T>(
  page: Page,
  cards: readonly ExportCard[],
  base: RenderContext,
  prefix: string,
  draw: DrawSide<T>,
): (T | undefined)[] {
  return page.sheet.placements.map((p, i) => {
    const card = cards[p.item]!;
    const ctx = cardContext({ ...base, idPrefix: `${prefix}c${i}_` }, card.scope);
    if (page.side === "front") {
      if (card.piece?.blank) return undefined;
      return draw(card.template, "face", { ...ctx, mechanics: card.mechanics, plies: card.plies });
    }
    return card.back && draw(card.back.template, card.back.side, ctx);
  });
}

const sheetOptions = (
  page: Page,
  cards: readonly ExportCard[],
  options: PageOptions,
  prefix: string,
) => ({
  cropMarks: options.cropMarks,
  idPrefix: prefix,
  assemblyText: options.assemblyText,
  codes: page.side === "front" ? page.sheet.placements.map((p) => cards[p.item]?.piece?.code) : [],
});

const prefixOf = (base: RenderContext, options: PageOptions) =>
  `${base.idPrefix}p${options.pageIndex}_`;

/**
 * One page of an export as SVG: `cards` are the items the sheet was laid
 * out from, `base` a print render context (target, variant, fonts, assets).
 */
export function pageSvg(
  page: Page,
  cards: readonly ExportCard[],
  base: RenderContext,
  options: PageOptions,
): SvgEl {
  const prefix = prefixOf(base, options);
  const arts = pageArts(page, cards, base, prefix, renderTemplateSvg);
  return sheetSvg(page.sheet, arts, sheetOptions(page, cards, options, prefix));
}

/** {@link pageSvg} with every filter baked into images (see flatCardArt), for PDF. */
export async function flatPageSvg(
  page: Page,
  cards: readonly ExportCard[],
  base: RenderContext,
  options: PageOptions & { rasterize: Rasterizer },
): Promise<SvgEl> {
  const prefix = prefixOf(base, options);
  const arts = await Promise.all(
    pageArts(page, cards, base, prefix, (template, side, ctx) =>
      flatCardArt(template, side, ctx, options.rasterize),
    ),
  );
  return sheetSvg(page.sheet, arts, sheetOptions(page, cards, options, prefix));
}
