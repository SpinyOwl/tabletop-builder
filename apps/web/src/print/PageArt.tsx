import { useMemo } from "react";
import { cutSheetSvg, pageSvg, sheetCuts, type ExportCard, type Page } from "@ttb/export";
import type { RenderContext } from "@ttb/render-svg";
import { toReact } from "../editor/toReact";
import { useI18n } from "../i18n/useI18n";
import { assemblyText } from "./pageText";

export interface PageArtProps {
  page: Page;
  index: number;
  cards: readonly ExportCard[];
  base: RenderContext;
  cropMarks: boolean;
  /** Draws the cut lines over the front pages. */
  cutLines: boolean;
}

/** A printed page drawn as the PDF will lay it out; cut lines on top when asked or when shapes are packed. */
export function PageArt({ page, index, cards, base, cropMarks, cutLines }: PageArtProps) {
  const { t } = useI18n();
  const svg = useMemo(() => {
    const options = { cropMarks, pageIndex: index, assemblyText: assemblyText(t) };
    const art = pageSvg(page, cards, base, options);
    if (!(cutLines || page.sheet.packed) || page.side !== "front") return art;
    const cuts = cutSheetSvg(sheetCuts(page.sheet, cards), page.sheet.paper);
    return { ...art, children: [...art.children, ...cuts.children] };
  }, [page, cards, base, cropMarks, cutLines, index, t]);
  return toReact(svg);
}
