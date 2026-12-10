import { cardContext, renderComponentSvg, type RenderContext, type SvgEl } from "@ttb/render-svg";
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
  component: ExportCard["component"],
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
    if (page.side === "front")
      return draw(card.component, "face", { ...ctx, mechanics: card.mechanics });
    return card.back && draw(card.back.component, card.back.side, ctx);
  });
}

const sheetOptions = (options: PageOptions, prefix: string) => ({
  cropMarks: options.cropMarks,
  idPrefix: prefix,
  assemblyText: options.assemblyText,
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
  const arts = pageArts(page, cards, base, prefix, renderComponentSvg);
  return sheetSvg(page.sheet, arts, sheetOptions(options, prefix));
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
    pageArts(page, cards, base, prefix, (component, side, ctx) =>
      flatCardArt(component, side, ctx, options.rasterize),
    ),
  );
  return sheetSvg(page.sheet, arts, sheetOptions(options, prefix));
}
