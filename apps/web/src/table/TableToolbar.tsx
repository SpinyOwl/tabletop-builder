import type { ReactNode } from "react";
import { Plus, Trash } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";

interface Props {
  /** False for a table that follows a Google Sheet. */
  editable: boolean;
  selectedRows: number;
  onAddRow(): void;
  /** Absent for a table whose columns are fixed (the translations table). */
  onAddColumn?: (() => void) | undefined;
  onDeleteRows(): void;
  /** Language tools after the edit buttons. */
  languages: ReactNode;
  /** Right-hand tools, e.g. the trash. */
  end: ReactNode;
}

/** Tool bar above the grid: add rows and columns, delete picked rows, trash. */
export function TableToolbar(props: Props) {
  const { editable, selectedRows, onAddRow, onAddColumn, onDeleteRows, languages, end } = props;
  const { t } = useI18n();
  return (
    <div className="etool" role="toolbar" aria-label={t("table.tools")} data-tour="table-tools">
      {editable && (
        <>
          <button type="button" className="btn small" onClick={onAddRow}>
            <Icon of={Plus} size={14} />
            {t("table.addRow")}
          </button>
          {onAddColumn && (
            <button type="button" className="btn small" onClick={onAddColumn}>
              <Icon of={Plus} size={14} />
              {t("table.addColumn")}
            </button>
          )}
        </>
      )}
      {editable && selectedRows > 0 && (
        <button type="button" className="btn small" onClick={onDeleteRows}>
          <Icon of={Trash} size={14} />
          {t("table.deleteRows", { count: selectedRows })}
        </button>
      )}
      {languages}
      <span className="grow" />
      {end}
    </div>
  );
}
