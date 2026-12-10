import { RotateCcw } from "lucide-react";
import { useI18n } from "../../i18n/useI18n";
import { Icon } from "../../ui/Icon";
import type { CardEdits } from "./useCardEdits";

/** Inspector header in "this card only" mode: what this card changes and a way back. */
export function CardOverrideBar({ edits, nodeIds }: { edits: CardEdits; nodeIds: string[] }) {
  const { t } = useI18n();
  if (!edits.active) return null;
  const changed = nodeIds.flatMap((id) => Object.keys(edits.overrides[id] ?? {}));
  return (
    <div className="card-override" role="status">
      <strong>{t("override.title")}</strong>
      {changed.length > 0 ? (
        <>
          <span className="muted">{t("override.changed", { list: changed.join(", ") })}</span>
          <button
            type="button"
            className="btn small"
            onClick={() => nodeIds.forEach((id) => edits.reset(id))}
          >
            <Icon of={RotateCcw} size={14} />
            {t("override.reset")}
          </button>
        </>
      ) : (
        <span className="muted">{t("override.none")}</span>
      )}
    </div>
  );
}
