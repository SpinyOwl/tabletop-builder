import type { ComponentKind } from "@ttb/core";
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

type Counted = "card" | "board" | "token";

/** "{n} поле", "{n} жетонов": a count with the word in its plural form. */
function plural(t: T, locale: Locale, what: Counted, n: number): string {
  const kind = new Intl.PluralRules(locale).select(n);
  const form = kind === "one" || kind === "few" || kind === "many" ? kind : "other";
  return t(`print.${what}.${form}`, { n });
}

/**
 * "7 стр., 1 поле", or with cards and tokens too: "9 стр., 18 карт, 60 жетонов, 1 поле".
 * Items count by their component kind; character sheets and boxes count as cards.
 */
export function printCount(
  t: T,
  locale: Locale,
  pages: readonly Page[],
  kinds: readonly ComponentKind[],
): string {
  const of = (kind: ComponentKind) => kinds.filter((k) => k === kind).length;
  const tokens = of("token");
  const boards = of("board");
  const cards = kinds.length - tokens - boards;
  const parts = [t("print.countPages", { n: pages.length })];
  if (cards > 0 || kinds.length === 0) parts.push(plural(t, locale, "card", cards));
  if (tokens > 0) parts.push(plural(t, locale, "token", tokens));
  if (boards > 0) parts.push(plural(t, locale, "board", boards));
  return parts.join(", ");
}
