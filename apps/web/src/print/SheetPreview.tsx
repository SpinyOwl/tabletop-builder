import { useMemo } from "react";
import { pageSvg, type ExportCard, type Page } from "@ttb/export";
import type { RenderContext } from "@ttb/render-svg";
import { useInView } from "../deck/useInView";
import { toReact } from "../editor/toReact";
import { useI18n } from "../i18n/useI18n";

interface Props {
  page: Page;
  index: number;
  cards: readonly ExportCard[];
  base: RenderContext;
  cropMarks: boolean;
}

function PageArt({ page, index, cards, base, cropMarks }: Props) {
  const svg = useMemo(
    () => pageSvg(page, cards, base, { cropMarks, pageIndex: index }),
    [page, cards, base, cropMarks, index],
  );
  return toReact(svg);
}

/** One printed page at paper proportions, drawn once it scrolls into view. */
export function SheetPreview(props: Props) {
  const { t } = useI18n();
  const [ref, seen] = useInView<HTMLLIElement>();
  const { width, height } = props.page.sheet.paper;
  return (
    <li ref={ref} className="sheet">
      <div className="sheet-paper" style={{ aspectRatio: `${width} / ${height}` }}>
        {seen && <PageArt {...props} />}
      </div>
      <span className="deck-caption">
        {t(props.page.side === "front" ? "print.pageFront" : "print.pageBack", {
          n: props.index + 1,
        })}
      </span>
    </li>
  );
}
