import type { AssemblyText, Page } from "@ttb/export";
import type { I18n } from "../i18n/context";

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
