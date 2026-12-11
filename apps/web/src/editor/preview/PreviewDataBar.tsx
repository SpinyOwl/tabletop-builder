import type { Project } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { PreviewRowChip } from "./PreviewRowChip";
import type { PreviewCard } from "./usePreviewCard";

/**
 * The data the canvas is drawn with (deck, card, language), in a bar under
 * the canvas: tools stay on top, data below, as on the board editor.
 */
export function PreviewDataBar({ project, preview }: { project: Project; preview: PreviewCard }) {
  const { t } = useI18n();
  return (
    <div className="etool data-bar" role="toolbar" aria-label={t("preview.dataBar")}>
      {preview.decks.length > 0 ? (
        <PreviewRowChip project={project} preview={preview} />
      ) : (
        <span className="muted tb-count">{t("preview.noDecks")}</span>
      )}
    </div>
  );
}
