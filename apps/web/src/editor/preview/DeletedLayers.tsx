import { Undo2 } from "lucide-react";
import { useI18n } from "../../i18n/useI18n";
import { Icon } from "../../ui/Icon";
import { deletedHere, type EditTarget } from "./editTarget";

/** Under the layer list: how many base layers this variant or card removed, and a way back. */
export function DeletedLayers({ target }: { target: EditTarget }) {
  const { t } = useI18n();
  const ids = deletedHere(target);
  if (ids.length === 0) return null;
  return (
    <p className="layers-deleted muted">
      {t("override.deleted", { count: ids.length })}
      <button type="button" className="btn small" onClick={() => ids.forEach(target.reset)}>
        <Icon of={Undo2} size={14} />
        {t("override.restore")}
      </button>
    </p>
  );
}
