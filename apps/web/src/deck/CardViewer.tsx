import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Maximize,
  Minus,
  Plus,
  Scissors,
  X,
} from "lucide-react";
import type { DeckCard, LocaleRequest, Table } from "@ttb/core";
import { cardContext, type RenderContext } from "@ttb/render-svg";
import { Ply3DDialog } from "../plies3d/Ply3DDialog";
import { useI18n } from "../i18n/useI18n";
import { usePan } from "../print/usePan";
import { useZoom } from "../print/useZoom";
import { cellView } from "../table/cellText";
import { Icon } from "../ui/Icon";
import { MenuButton, type MenuEntry } from "../ui/MenuButton";
import { useHotkeys } from "../keymap/useHotkeys";
import { CardFace, type DeckScope, type DrawnSide } from "./CardFace";
import { useCardFlip } from "./useCardFlip";
import { ViewerStrip } from "./ViewerStrip";

interface Props {
  /** The cards in the order the deck tab shows them. */
  cards: readonly DeckCard[];
  at: number;
  table: Table | undefined;
  req: LocaleRequest;
  base: RenderContext;
  scope: DeckScope;
  backOf(card: DeckCard): DrawnSide | undefined;
  captionOf(card: DeckCard): string;
  /** The card's menu; "open large" is left out here. */
  actions: readonly MenuEntry[];
  onAt(at: number): void;
  onClose(): void;
}

/** The row's cells as name → text in the preview language. */
function RowCells({ table, card, req }: { table: Table; card: DeckCard; req: LocaleRequest }) {
  return (
    <dl className="cv-cells">
      {table.columns.map((c) => (
        <div key={c.id}>
          <dt>{c.name}</dt>
          <dd>{cellView(card.row.cells[c.id], c, req).text || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

type Zoom = ReturnType<typeof useZoom>;

/** Zoom out, level, zoom in, fit. */
function ZoomButtons({ zoom }: { zoom: Zoom }) {
  const { t } = useI18n();
  return (
    <>
      <button
        type="button"
        className="icon-btn"
        aria-label={t("print.zoomOut")}
        disabled={!zoom.canZoomOut}
        onClick={zoom.zoomOut}
      >
        <Icon of={Minus} />
      </button>
      <span className="viewer-zoom" aria-live="polite">
        {Math.round(zoom.zoom * 100)}%
      </span>
      <button
        type="button"
        className="icon-btn"
        aria-label={t("print.zoomIn")}
        disabled={!zoom.canZoomIn}
        onClick={zoom.zoomIn}
      >
        <Icon of={Plus} />
      </button>
      <button type="button" className="icon-btn" aria-label={t("print.zoomFit")} onClick={zoom.fit}>
        <Icon of={Maximize} />
      </button>
    </>
  );
}

interface BarProps {
  title: ReactNode;
  flipped: boolean;
  onSide(back: boolean): void;
  bleed: boolean;
  onBleed(): void;
  zoom: Zoom;
  actions: readonly MenuEntry[];
  /** Opens the card's layers in 3D; absent for an unlayered card. */
  on3d?: (() => void) | undefined;
  onClose(): void;
}

/** Viewer title bar: card name and place, side, bleed, zoom, close. */
function ViewerBar(props: BarProps) {
  const { title, flipped, onSide, bleed, onBleed, zoom, actions, on3d, onClose } = props;
  const { t } = useI18n();
  return (
    <div className="viewer-bar">
      <span className="viewer-title">{title}</span>
      <span className="grow" />
      <div className="seg" role="group" aria-label={t("editor.side")}>
        <button type="button" aria-pressed={!flipped} onClick={() => onSide(false)}>
          {t("side.face")}
        </button>
        <button type="button" aria-pressed={flipped} onClick={() => onSide(true)}>
          {t("side.back")}
        </button>
      </div>
      <button
        type="button"
        className="icon-btn"
        aria-label={t("deck.showBleed")}
        aria-pressed={bleed}
        onClick={onBleed}
      >
        <Icon of={Scissors} />
      </button>
      {on3d && (
        <button type="button" className="icon-btn" aria-label={t("plies.open3d")} onClick={on3d}>
          <Icon of={Box} />
        </button>
      )}
      <ZoomButtons zoom={zoom} />
      <MenuButton icon={Ellipsis} label={t("deck.cardActions")} items={[...actions]} iconOnly />
      <button
        type="button"
        className="icon-btn"
        aria-label={t("deck.closeViewer")}
        onClick={onClose}
      >
        <Icon of={X} />
      </button>
    </div>
  );
}

function NavButton({
  next,
  disabled,
  onClick,
}: {
  next: boolean;
  disabled: boolean;
  onClick(): void;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="cv-nav"
      aria-label={t(next ? "deck.nextCard" : "deck.prevCard")}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon of={next ? ChevronRight : ChevronLeft} size={20} />
    </button>
  );
}

/** Keys of the viewer: ← → cards, Space turns over, + − 0 zoom, Esc closes. */
function useViewerKeys(
  go: (step: number) => void,
  flip: () => void,
  zoom: Zoom,
  onClose: () => void,
) {
  useHotkeys({
    "viewer.previous": () => go(-1),
    "viewer.next": () => go(1),
    "viewer.flip": flip,
    "viewer.zoomIn": zoom.zoomIn,
    "viewer.zoomOut": zoom.zoomOut,
    "viewer.fit": zoom.fit,
    "viewer.close": onClose,
  });
}

/**
 * One card full-window: turn it over (Space, a click or a sideways drag),
 * page with ← →, zoom with + − 0, show the bleed, Esc closes.
 */
export function CardViewer(props: Props) {
  const { cards, at, table, req, base, scope, backOf, captionOf, actions, onAt, onClose } = props;
  const { t } = useI18n();
  const zoom = useZoom();
  const pan = usePan();
  const turn = useCardFlip();
  const [bleed, setBleed] = useState(false);
  const [viewing3d, setViewing3d] = useState(false);
  const big = useMemo(
    () => ({ ...base, idPrefix: `${base.idPrefix}x${Number(bleed)}` }),
    [base, bleed],
  );
  const card = cards[at]!;
  const back = backOf(card);
  const { show } = turn;
  const go = useMemo(
    () => (step: number) => {
      const next = at + step;
      if (next < 0 || next >= cards.length) return;
      show(false);
      onAt(next);
    },
    [at, cards.length, show, onAt],
  );
  useViewerKeys(go, turn.flip, zoom, onClose);
  const pad = bleed ? 2 * card.template.bleed : 0;
  const style = {
    "--ratio": (card.template.width + pad) / (card.template.height + pad),
    "--zoom": zoom.zoom,
    "--turn": `${turn.angle}deg`,
  } as CSSProperties;
  const caption = captionOf(card);
  const zoomed = zoom.zoom > 1;

  return (
    <div className="viewer card-viewer" role="dialog" aria-modal="true" aria-label={caption}>
      <ViewerBar
        title={
          <>
            <strong>{caption}</strong>{" "}
            <span className="muted">
              {t("deck.viewerPlace", { at: at + 1, total: cards.length })}
            </span>
          </>
        }
        flipped={turn.flipped}
        onSide={turn.show}
        bleed={bleed}
        onBleed={() => setBleed(!bleed)}
        zoom={zoom}
        actions={actions}
        on3d={card.template.plies.length ? () => setViewing3d(true) : undefined}
        onClose={onClose}
      />
      {viewing3d && (
        <Ply3DDialog
          template={card.template}
          ctx={cardContext(big, { ...scope, row: card.row, index: card.index, copy: card.copy })}
          onClose={() => setViewing3d(false)}
        />
      )}
      <div className="cv-body">
        <NavButton next={false} disabled={at === 0} onClick={() => go(-1)} />
        <div
          className="viewer-area cv-area"
          data-zoomed={zoomed || undefined}
          {...(zoomed ? pan : {})}
        >
          <div
            className="cv-card"
            data-dragging={turn.dragging || undefined}
            style={style}
            title={t("deck.flipHint")}
            {...(zoomed ? {} : turn.handlers)}
          >
            <div className="cv-side cv-front">
              <CardFace card={card} base={big} scope={scope} bleed={bleed} />
            </div>
            <div className="cv-side cv-back">
              {back ? (
                <CardFace card={card} base={big} scope={scope} drawn={back} bleed={bleed} />
              ) : (
                <div className="deck-noback">{t("deck.noBackShort")}</div>
              )}
            </div>
          </div>
        </div>
        <NavButton next disabled={at === cards.length - 1} onClick={() => go(1)} />
        {table && (
          <aside className="cv-panel" aria-label={t("deck.rowData")}>
            <h3>{t("deck.rowData")}</h3>
            <RowCells table={table} card={card} req={req} />
          </aside>
        )}
      </div>
      <ViewerStrip
        cards={cards}
        at={at}
        captionOf={captionOf}
        base={base}
        scope={scope}
        onPick={(i) => {
          show(false);
          onAt(i);
        }}
      />
      <p className="cv-keys muted">{t("deck.viewerKeys")}</p>
    </div>
  );
}
