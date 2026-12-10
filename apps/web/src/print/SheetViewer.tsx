import { useEffect, type CSSProperties, type WheelEvent } from "react";
import { ChevronLeft, ChevronRight, Maximize, Minus, Plus, X } from "lucide-react";
import type { ExportCard, Page } from "@ttb/export";
import type { RenderContext } from "@ttb/render-svg";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { PageArt } from "./PageArt";
import { usePan } from "./usePan";
import { useZoom } from "./useZoom";

interface Props {
  pages: readonly Page[];
  index: number;
  cards: readonly ExportCard[];
  base: RenderContext;
  cropMarks: boolean;
  onIndex(index: number): void;
  onClose(): void;
}

/** Keys of the viewer: ← → pages, + − 0 zoom, Esc closes. */
function useViewerKeys(actions: Record<string, () => void>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const run = actions[e.key];
      if (!run) return;
      e.preventDefault();
      run();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actions]);
}

/** A printed page full-window: zoom with buttons, Ctrl+wheel or keys, drag to pan, page through. */
export function SheetViewer({ pages, index, cards, base, cropMarks, onIndex, onClose }: Props) {
  const { t } = useI18n();
  const { zoom, zoomIn, zoomOut, fit, canZoomIn, canZoomOut } = useZoom();
  const pan = usePan();
  const page = pages[index]!;
  const { width, height } = page.sheet.paper;
  const go = (step: number) => {
    const next = index + step;
    if (next >= 0 && next < pages.length) onIndex(next);
  };
  useViewerKeys({
    ArrowLeft: () => go(-1),
    ArrowRight: () => go(1),
    "+": zoomIn,
    "=": zoomIn,
    "-": zoomOut,
    "0": fit,
    Escape: onClose,
  });
  const onWheel = (e: WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    (e.deltaY < 0 ? zoomIn : zoomOut)();
  };
  const side = t(page.side === "front" ? "print.pageFront" : "print.pageBack", { n: index + 1 });

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={side}>
      <div className="viewer-bar">
        <button
          type="button"
          className="icon-btn"
          aria-label={t("print.prevPage")}
          disabled={index === 0}
          onClick={() => go(-1)}
        >
          <Icon of={ChevronLeft} />
        </button>
        <span className="viewer-title">
          {t("print.pageOf", { page: side, total: pages.length })}
        </span>
        <button
          type="button"
          className="icon-btn"
          aria-label={t("print.nextPage")}
          disabled={index === pages.length - 1}
          onClick={() => go(1)}
        >
          <Icon of={ChevronRight} />
        </button>
        <span className="grow" />
        <button
          type="button"
          className="icon-btn"
          aria-label={t("print.zoomOut")}
          disabled={!canZoomOut}
          onClick={zoomOut}
        >
          <Icon of={Minus} />
        </button>
        <span className="viewer-zoom" aria-live="polite">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          className="icon-btn"
          aria-label={t("print.zoomIn")}
          disabled={!canZoomIn}
          onClick={zoomIn}
        >
          <Icon of={Plus} />
        </button>
        <button type="button" className="icon-btn" aria-label={t("print.zoomFit")} onClick={fit}>
          <Icon of={Maximize} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={t("print.closeViewer")}
          onClick={onClose}
        >
          <Icon of={X} />
        </button>
      </div>
      <div className="viewer-area" data-zoomed={zoom > 1 || undefined} onWheel={onWheel} {...pan}>
        <div
          className="viewer-paper"
          style={
            {
              aspectRatio: `${width} / ${height}`,
              "--ratio": width / height,
              "--zoom": zoom,
            } as CSSProperties
          }
        >
          <PageArt page={page} index={index} cards={cards} base={base} cropMarks={cropMarks} />
        </div>
      </div>
    </div>
  );
}
