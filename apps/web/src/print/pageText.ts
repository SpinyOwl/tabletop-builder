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

/** Items printed as tiles, an assembly page or a page of their own size: the large boards. */
export function boardCount(pages: readonly Page[]): number {
  const boards = new Set<number>();
  for (const { sheet } of pages) {
    if (sheet.tile || sheet.assembly || sheet.fullPage) boards.add(sheet.placements[0]!.item);
  }
  return boards.size;
}

/** "7 стр., 1 поле", or with cards too: "9 стр., 18 карт, 1 поле". */
export function printCount(t: T, locale: Locale, pages: readonly Page[], items: number): string {
  const boards = boardCount(pages);
  if (boards === 0) return t("print.count", { pages: pages.length, cards: items });
  const kind = new Intl.PluralRules(locale).select(boards);
  const word = t(
    `print.board.${kind === "one" || kind === "few" || kind === "many" ? kind : "other"}`,
    {
      n: boards,
    },
  );
  const cards = items - boards;
  if (cards === 0) return t("print.countBoards", { pages: pages.length, boards: word });
  return t("print.countMixed", { pages: pages.length, cards, boards: word });
}
