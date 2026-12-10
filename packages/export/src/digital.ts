import type { Size } from "@ttb/core";
import {
  cardContext,
  h,
  num,
  renderComponentSvg,
  type RenderContext,
  type SvgEl,
} from "@ttb/render-svg";
import { atlasJson, atlasLayout } from "./atlas";
import { toPixels, type PixelSize } from "./pixels";
import type { ExportCard, ExportSet } from "./plan";
import { ttsSheets } from "./tts";

/** An image the platform draws to PNG: `svg` in mm, drawn at `px`. */
export interface ImageFile {
  path: string;
  svg: SvgEl;
  px: PixelSize;
}

export interface TextFile {
  path: string;
  text: string;
}

export type OutputFile = ImageFile | TextFile;

/** Card side without bleed, the way screens and game tables show it. */
function sideArt(
  card: ExportCard,
  side: "face" | "back",
  base: RenderContext,
  prefix: string,
): SvgEl | undefined {
  const ctx = cardContext({ ...base, idPrefix: prefix }, card.scope);
  if (side === "face") return renderComponentSvg(card.component, "face", ctx, { bleed: false });
  return (
    card.back && renderComponentSvg(card.back.component, card.back.side, ctx, { bleed: false })
  );
}

const trimOf = (card: ExportCard): Size => ({
  width: card.component.width,
  height: card.component.height,
});

/** Card arts in a `columns` × `rows` grid of `cell`-sized slots, in mm. */
export function gridSvg(
  arts: readonly (SvgEl | undefined)[],
  cell: Size,
  columns: number,
  rows: number,
): SvgEl {
  const width = columns * cell.width;
  const height = rows * cell.height;
  const placed = arts.map(
    (art, i) =>
      art && {
        ...art,
        attrs: {
          ...art.attrs,
          x: (i % columns) * cell.width,
          y: Math.floor(i / columns) * cell.height,
          width: cell.width,
          height: cell.height,
        },
      },
  );
  return h(
    "svg",
    { xmlns: "http://www.w3.org/2000/svg", viewBox: `0 0 ${num(width)} ${num(height)}` },
    ...placed,
  );
}

const faces = (cards: readonly ExportCard[], base: RenderContext) =>
  cards.map((card, i) => sideArt(card, "face", base, `c${i}_`));

/** One PNG per card face, named after the card. */
export function cardImageFiles(
  set: ExportSet,
  base: RenderContext,
  dpi: number,
  dir = "",
): ImageFile[] {
  return set.cards.map((card, i) => ({
    path: `${dir}${card.name}.png`,
    svg: sideArt(card, "face", base, `c${i}_`)!,
    px: toPixels(trimOf(card), dpi),
  }));
}

/**
 * Tabletop Simulator Custom Deck images: face sheets of up to 10 × 7 and
 * the back of the first card. Cards take the first card's size.
 */
export function ttsFiles(
  set: ExportSet,
  base: RenderContext,
  dpi: number,
  stem: string,
): ImageFile[] {
  const first = set.cards[0];
  if (!first) return [];
  const trim = trimOf(first);
  const arts = faces(set.cards, base);
  const sheets = ttsSheets(set.cards.length, trim, dpi);
  const files = sheets.map((sheet, k) => ({
    path: sheets.length === 1 ? `${stem}.png` : `${stem} ${k + 1}.png`,
    svg: gridSvg(
      sheet.cards.map((i) => arts[i]),
      trim,
      sheet.columns,
      sheet.rows,
    ),
    px: { width: sheet.columns * sheet.cell.width, height: sheet.rows * sheet.cell.height },
  }));
  const back = sideArt(first, "back", base, "back_");
  return back
    ? [...files, { path: `${stem} back.png`, svg: back, px: toPixels(trim, dpi) }]
    : files;
}

/** Every card face in one image plus its TexturePacker JSON. */
export function atlasFiles(
  set: ExportSet,
  base: RenderContext,
  dpi: number,
  stem: string,
): OutputFile[] {
  const first = set.cards[0];
  if (!first) return [];
  const trim = trimOf(first);
  const atlas = atlasLayout(
    set.cards.map((c) => c.name),
    trim,
    dpi,
  );
  return [
    {
      path: `${stem}.png`,
      svg: gridSvg(faces(set.cards, base), trim, atlas.columns, atlas.rows),
      px: atlas.size,
    },
    { path: `${stem}.json`, text: atlasJson(atlas, `${stem.split("/").at(-1)}.png`) },
  ];
}
