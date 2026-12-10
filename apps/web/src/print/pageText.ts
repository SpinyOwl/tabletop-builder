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

/** Items on sheets packed in offset lines: the round and hex tokens. */
export function tokenCount(pages: readonly Page[]): number {
  return pages
    .filter((p) => p.side === "front" && p.sheet.packed)
    .reduce((n, p) => n + p.sheet.placements.length, 0);
}

type Counted = "board" | "token";

/** "{n} поле", "{n} жетонов": a count with the word in its plural form. */
function plural(t: T, locale: Locale, what: Counted, n: number): string {
  const kind = new Intl.PluralRules(locale).select(n);
  const form = kind === "one" || kind === "few" || kind === "many" ? kind : "other";
  return t(`print.${what}.${form}`, { n });
}

/** "7 стр., 1 поле", or with cards and tokens too: "9 стр., 18 карт, 60 жетонов, 1 поле". */
export function printCount(t: T, locale: Locale, pages: readonly Page[], items: number): string {
  const boards = boardCount(pages);
  const tokens = tokenCount(pages);
  const cards = items - boards - tokens;
  const parts = [t("print.countPages", { n: pages.length })];
  if (cards > 0 || items === 0) parts.push(t("print.countCards", { n: cards }));
  if (tokens > 0) parts.push(plural(t, locale, "token", tokens));
  if (boards > 0) parts.push(plural(t, locale, "board", boards));
  return parts.join(", ");
}
