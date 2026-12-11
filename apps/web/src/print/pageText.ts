import type { AssemblyText, Page } from "@ttb/export";
import type { I18n } from "../i18n/context";
import type { Locale } from "../i18n/locale";

type T = I18n["t"];

/** "Page 3 · front", or what a page of a tiled board is: its assembly map or a named tile. */
export function pageLabel(t: T, page: Page, index: number): string {
  const n = index + 1;
  if (page.sheet.assembly) return t("print.pageAssembly", { n });
  if (page.sheet.tile) return t("print.pageTile", { n, tile: page.sheet.tile.id });
  return t(page.side === "front" ? "print.pageFront" : "print.pageBack", { n });
}

/** Title and steps printed on the assembly page of a tiled board. */
export function assemblyText(t: T): AssemblyText {
  return {
    title: t("print.assemblyTitle"),
    steps: [t("print.assemblyCut"), t("print.assemblyGlue"), t("print.assemblyMount")],
  };
}

type Counted = "piece" | "board" | "sheet";

/** "{n} деталей", "{n} поле": a count with the word in its plural form. */
function plural(t: T, locale: Locale, what: Counted, n: number): string {
  const kind = new Intl.PluralRules(locale).select(n);
  const form = kind === "one" || kind === "few" || kind === "many" ? kind : "other";
  return t(`print.${what}.${form}`, { n });
}

/** Items printed in tiles (larger than the paper), and how many tile sheets they take. */
function tiled(pages: readonly Page[]): { items: number; sheets: number } {
  const tiles = pages.filter((p) => p.side === "front" && p.sheet.tile);
  const items = new Set(tiles.flatMap((p) => p.sheet.placements.map((pl) => pl.item)));
  return { items: items.size, sheets: tiles.length };
}

/**
 * "9 стр., 78 деталей", or with a board too big for the paper:
 * "15 стр., 78 деталей, 1 поле на 6 листах". What a piece is (card, token,
 * sheet) is up to the template; only tiling tells a board apart.
 */
export function printCount(t: T, locale: Locale, pages: readonly Page[], items: number): string {
  const boards = tiled(pages);
  const pieces = items - boards.items;
  const parts = [t("print.countPages", { n: pages.length })];
  if (pieces > 0 || items === 0) parts.push(plural(t, locale, "piece", pieces));
  if (boards.items > 0)
    parts.push(
      t("print.boardOnSheets", {
        boards: plural(t, locale, "board", boards.items),
        sheets: plural(t, locale, "sheet", boards.sheets),
      }),
    );
  return parts.join(", ");
}
