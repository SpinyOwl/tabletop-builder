import { useMemo } from "react";
import { pageSvg, type ExportCard, type Page } from "@ttb/export";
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
}

/** A printed page drawn as the PDF will lay it out. */
export function PageArt({ page, index, cards, base, cropMarks }: PageArtProps) {
  const { t } = useI18n();
  const svg = useMemo(
    () =>
      pageSvg(page, cards, base, { cropMarks, pageIndex: index, assemblyText: assemblyText(t) }),
    [page, cards, base, cropMarks, index, t],
  );
  return toReact(svg);
}
