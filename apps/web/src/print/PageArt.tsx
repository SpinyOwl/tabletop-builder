import { useMemo } from "react";
import { cutSheetSvg, pageSvg, sheetCuts, type ExportCard, type Page } from "@ttb/export";
import type { RenderContext } from "@ttb/render-svg";
import { toReact } from "../editor/toReact";

export interface PageArtProps {
  page: Page;
  index: number;
  cards: readonly ExportCard[];
  base: RenderContext;
  cropMarks: boolean;
  /** Draws the cut lines over the front pages. */
  cutLines: boolean;
}

/** A printed page drawn as the PDF will lay it out. */
export function PageArt({ page, index, cards, base, cropMarks, cutLines }: PageArtProps) {
  const svg = useMemo(() => {
    const art = pageSvg(page, cards, base, { cropMarks, pageIndex: index });
    if (!cutLines || page.side !== "front") return art;
    const cuts = cutSheetSvg(sheetCuts(page.sheet, cards), page.sheet.paper);
    return { ...art, children: [...art.children, ...cuts.children] };
  }, [page, cards, base, cropMarks, cutLines, index]);
  return toReact(svg);
}
