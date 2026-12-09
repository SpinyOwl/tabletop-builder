import type { ReactNode } from "react";
import { Plus, Trash } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";

interface Props {
  selectedRows: number;
  onAddRow(): void;
  onAddColumn(): void;
  onDeleteRows(): void;
  /** Right-hand tools, e.g. the trash. */
  end: ReactNode;
}

/** Tool bar above the grid: add rows and columns, delete picked rows, trash. */
export function TableToolbar({ selectedRows, onAddRow, onAddColumn, onDeleteRows, end }: Props) {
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
      {selectedRows > 0 && (
        <button type="button" className="btn small" onClick={onDeleteRows}>
          <Icon of={Trash} size={14} />
          {t("table.deleteRows", { count: selectedRows })}
        </button>
      )}
      <span className="grow" />
      {end}
    </div>
  );
}
