import { useMemo } from "react";
import { pageSvg, type ExportCard, type Page } from "@ttb/export";
import { h, type RenderContext } from "@ttb/render-svg";
import { toReact } from "../editor/toReact";
import { useI18n } from "../i18n/useI18n";
import { cutOutlines } from "./cutOutlines";
import { assemblyText } from "./pageText";

export interface PageArtProps {
  page: Page;
  index: number;
  cards: readonly ExportCard[];
  base: RenderContext;
  cropMarks: boolean;
}

/** A printed page drawn as the PDF will lay it out, with shaped cut lines on top. */
export function PageArt({ page, index, cards, base, cropMarks }: PageArtProps) {
  const { t } = useI18n();
  const svg = useMemo(() => {
    const art = pageSvg(page, cards, base, {
      cropMarks,
      pageIndex: index,
      assemblyText: assemblyText(t),
    });
    const cuts = cutOutlines(page.sheet, cards);
    return cuts ? h(art.tag, art.attrs, ...art.children, cuts) : art;
  }, [page, cards, base, cropMarks, index, t]);
  return toReact(svg);
}
