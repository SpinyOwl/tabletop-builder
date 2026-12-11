import { useI18n } from "../i18n/useI18n";
import { CARD_SIZE } from "./deckViewPrefs";

/** Card size in the deck tab (also Ctrl + wheel). */
export function CardSizeSlider({ size, onSize }: { size: number; onSize(size: number): void }) {
  const { t } = useI18n();
  return (
    <input
      className="deck-size"
      type="range"
      min={CARD_SIZE.min}
      max={CARD_SIZE.max}
      step={CARD_SIZE.step}
      value={size}
      aria-label={t("deck.size")}
      title={t("deck.sizeHint")}
      onChange={(e) => onSize(Number(e.target.value))}
    />
  );
}
