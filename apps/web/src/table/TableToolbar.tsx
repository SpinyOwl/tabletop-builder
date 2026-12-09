import { Plus } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";

/** Tool bar above the grid: add a row or a column. */
export function TableToolbar({ onAddRow, onAddColumn }: { onAddRow(): void; onAddColumn(): void }) {
  const { t } = useI18n();
  return (
    <div className="etool" role="toolbar" aria-label={t("table.tools")}>
      <button type="button" className="btn small" onClick={onAddRow}>
        <Icon of={Plus} size={14} />
        {t("table.addRow")}
      </button>
      <button type="button" className="btn small" onClick={onAddColumn}>
        <Icon of={Plus} size={14} />
        {t("table.addColumn")}
      </button>
    </div>
  );
}
