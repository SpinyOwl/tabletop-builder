import { useMemo, useState, type CSSProperties } from "react";
import { Shuffle, X } from "lucide-react";
import { parseSeed, type DeckCard, type LocaleRequest, type Table } from "@ttb/core";
import type { RenderContext } from "@ttb/render-svg";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import type { MenuEntry } from "../ui/MenuButton";
import { useWindowKeys } from "../ui/useWindowKeys";
import { CardFace, type DeckScope, type DrawnSide } from "./CardFace";
import { CardViewer } from "./CardViewer";
import { useDealtHand, type DealtHand } from "./useDealtHand";

/** What drawing a deck card large takes, shared by the hand and the large view. */
export interface CardDrawing {
  table: Table | undefined;
  req: LocaleRequest;
  base: RenderContext;
  scope: DeckScope;
  backOf(card: DeckCard): DrawnSide | undefined;
  captionOf(card: DeckCard): string;
}

interface Props {
  /** Every card of the deck, copies included: the pile the hand is dealt from. */
  cards: readonly DeckCard[];
  drawing: CardDrawing;
  actionsOf(card: DeckCard): readonly MenuEntry[];
  onClose(): void;
}

/** Tilt and drop of each card so that the hand fans out from its middle. */
function fanStyle(i: number, count: number): CSSProperties {
  const offset = i - (count - 1) / 2;
  const step = Math.min(6, 36 / Math.max(count, 1));
  return {
    "--angle": `${offset * step}deg`,
    "--drop": `${Math.abs(offset) ** 2 * Math.min(4, 24 / count)}px`,
  } as CSSProperties;
}

/** Hand size, seed and «deal again». */
function DealControls({ dealt, total }: { dealt: DealtHand; total: number }) {
  const { t } = useI18n();
  const [seedText, setSeedText] = useState<string>();
  return (
    <>
      <label className="hand-field">
        {t("deck.handSize")}
        <input
          type="number"
          min={1}
          max={total}
          value={dealt.size}
          onChange={(e) => dealt.setSize(Math.max(1, Math.min(total, Number(e.target.value))))}
        />
      </label>
      <label className="hand-field" title={t("deck.seedHint")}>
        {t("deck.seed")}
        <input
          inputMode="numeric"
          value={seedText ?? String(dealt.seed)}
          onChange={(e) => {
            const seed = parseSeed(e.target.value);
            setSeedText(seed === undefined ? e.target.value : undefined);
            if (seed !== undefined) dealt.setSeed(seed);
          }}
          onBlur={() => setSeedText(undefined)}
        />
      </label>
      <button
        type="button"
        className="btn small"
        onClick={() => {
          setSeedText(undefined);
          dealt.again();
        }}
      >
        <Icon of={Shuffle} size={14} />
        {t("deck.dealAgain")}
      </button>
    </>
  );
}

/**
 * «Deal a hand»: random cards from the deck, fanned out; the seed repeats a
 * hand, a click opens a card large, Esc closes.
 */
export function HandViewer({ cards, drawing, actionsOf, onClose }: Props) {
  const { t } = useI18n();
  const dealt = useDealtHand(cards);
  const { hand } = dealt;
  const [at, setAt] = useState<number>();
  const base = useMemo(
    () => ({ ...drawing.base, idPrefix: `${drawing.base.idPrefix}h` }),
    [drawing.base],
  );
  const keys = useMemo(() => (at === undefined ? { Escape: onClose } : {}), [at, onClose]);
  useWindowKeys(keys);

  return (
    <div className="viewer hand-viewer" role="dialog" aria-modal="true" aria-label={t("deck.hand")}>
      <div className="viewer-bar">
        <span className="viewer-title">
          <strong>{t("deck.hand")}</strong>{" "}
          <span className="muted">
            {t("deck.handPlace", { count: hand.length, cards: cards.length })}
          </span>
        </span>
        <span className="grow" />
        <DealControls dealt={dealt} total={cards.length} />
        <button
          type="button"
          className="icon-btn"
          aria-label={t("deck.closeViewer")}
          onClick={onClose}
        >
          <Icon of={X} />
        </button>
      </div>
      <ul className="hand-fan" style={{ "--count": hand.length } as CSSProperties}>
        {hand.map((card, i) => (
          <li key={`${card.row.id}:${card.copy}`} style={fanStyle(i, hand.length)}>
            <button
              type="button"
              className="hand-card"
              aria-label={drawing.captionOf(card)}
              onClick={() => setAt(i)}
            >
              <CardFace card={card} base={base} scope={drawing.scope} />
            </button>
          </li>
        ))}
      </ul>
      <p className="cv-keys muted">{t("deck.handKeys")}</p>
      {at !== undefined && (
        <CardViewer
          {...drawing}
          cards={hand}
          at={at}
          actions={actionsOf(hand[at]!)}
          onAt={setAt}
          onClose={() => setAt(undefined)}
        />
      )}
    </div>
  );
}
