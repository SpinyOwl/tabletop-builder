import { useInView } from "../deck/useInView";
import { useI18n } from "../i18n/useI18n";
import { PageArt, type PageArtProps } from "./PageArt";

interface Props extends PageArtProps {
  onOpen(index: number): void;
}

/** One printed page at paper proportions, drawn once it scrolls into view; a click opens it large. */
export function SheetPreview({ onOpen, ...art }: Props) {
  const { t } = useI18n();
  const [ref, seen] = useInView<HTMLLIElement>();
  const { width, height } = art.page.sheet.paper;
  const label = t(art.page.side === "front" ? "print.pageFront" : "print.pageBack", {
    n: art.index + 1,
  });
  return (
    <li ref={ref} className="sheet">
      <button
        type="button"
        className="sheet-paper"
        style={{ aspectRatio: `${width} / ${height}` }}
        aria-label={t("print.openPage", { page: label })}
        onClick={() => onOpen(art.index)}
      >
        {seen && <PageArt {...art} />}
      </button>
      <span className="deck-caption">{label}</span>
    </li>
  );
}
