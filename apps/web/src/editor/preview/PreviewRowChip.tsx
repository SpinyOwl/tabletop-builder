import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePreviewRows } from "./previewRowStore";
import type { Project } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { Icon } from "../../ui/Icon";
import { LocaleSwitch } from "../../ui/LocaleSwitch";
import type { PreviewCard } from "./usePreviewCard";

const BARE = "";

/** Tool bar chip: which deck card fills the template, ← → through its cards, language. */
export function PreviewRowChip({ project, preview }: { project: Project; preview: PreviewCard }) {
  const { t } = useI18n();
  const { decks, deck, position, title } = preview;
  const cardOnly = usePreviewRows((s) => s.cardOnly);
  const setCardOnly = usePreviewRows((s) => s.setCardOnly);
  if (decks.length === 0) return null;
  return (
    <div className="preview-row" role="group" aria-label={t("preview.row")}>
      <select
        aria-label={t("preview.deck")}
        value={deck?.id ?? BARE}
        onChange={(e) => preview.pickDeck(e.target.value === BARE ? null : e.target.value)}
      >
        <option value={BARE}>{t("preview.bare")}</option>
        {decks.map(({ deck: d }) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
      {position && (
        <>
          <button
            type="button"
            className="icon-btn"
            title={t("preview.prev")}
            onClick={() => preview.step(-1)}
          >
            <Icon of={ChevronLeft} size={14} />
          </button>
          <span className="preview-pos">
            {position.at} / {position.of}
            {title && <span className="preview-title"> · {title}</span>}
          </span>
          <button
            type="button"
            className="icon-btn"
            title={t("preview.next")}
            onClick={() => preview.step(1)}
          >
            <Icon of={ChevronRight} size={14} />
          </button>
          <button
            type="button"
            className="btn small"
            aria-pressed={cardOnly}
            title={t("override.modeHint")}
            onClick={() => setCardOnly(!cardOnly)}
          >
            {t("override.mode")}
          </button>
        </>
      )}
      <LocaleSwitch
        labelled
        locales={project.locales}
        value={preview.locale}
        onChange={preview.chooseLocale}
      />
    </div>
  );
}
