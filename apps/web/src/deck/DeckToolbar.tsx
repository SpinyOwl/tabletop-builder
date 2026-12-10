import type { LocaleRequest, Project } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { LocaleSwitch } from "../ui/LocaleSwitch";
import { CARD_SIZE, type DeckSide, type DeckViewPrefs } from "./deckViewPrefs";

const SIDES: readonly DeckSide[] = ["face", "back", "both"];

interface Props {
  project: Project;
  req: LocaleRequest;
  onLocale(code: string): void;
  prefs: DeckViewPrefs;
  onPrefs(patch: Partial<DeckViewPrefs>): void;
  /** "6 cards from 3 rows". */
  count: string;
}

/** Deck tab tool bar: language, side, card count and card size. */
export function DeckToolbar({ project, req, onLocale, prefs, onPrefs, count }: Props) {
  const { t } = useI18n();
  return (
    <div className="etool" role="toolbar" aria-label={t("deck.tools")}>
      <LocaleSwitch locales={project.locales} value={req.locale} onChange={onLocale} />
      <div className="seg" role="group" aria-label={t("editor.side")}>
        {SIDES.map((side) => (
          <button
            key={side}
            type="button"
            aria-pressed={prefs.side === side}
            onClick={() => onPrefs({ side })}
          >
            {t(`side.${side}`)}
          </button>
        ))}
      </div>
      <span className="grow" />
      <span className="muted deck-count">{count}</span>
      <input
        className="deck-size"
        type="range"
        min={CARD_SIZE.min}
        max={CARD_SIZE.max}
        step={CARD_SIZE.step}
        value={prefs.size}
        aria-label={t("deck.size")}
        title={t("deck.sizeHint")}
        onChange={(e) => onPrefs({ size: Number(e.target.value) })}
      />
    </div>
  );
}
