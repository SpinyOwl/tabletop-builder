import type { ReactNode } from "react";
import { Plus, Search, Trash } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { ToolbarOverflow } from "../ui/ToolbarOverflow";
import { Icon } from "../ui/Icon";

interface Props {
  /** False for a table that follows a Google Sheet. */
  editable: boolean;
  selectedRows: number;
  onAddRow(): void;
  /** Absent for a table whose columns are fixed (the translations table). */
  onAddColumn?: ((anchor: DOMRect) => void) | undefined;
  onDeleteRows(): void;
  query: string;
  onQuery(query: string): void;
  /** Language tools after the search field. */
  languages: ReactNode;
  /** Right-hand tools, e.g. the trash. */
  end: ReactNode;
}

/** Tool bar above the grid: add rows and columns, delete picked rows, search, language, data, trash. */
export function TableToolbar(props: Props) {
  const { editable, selectedRows, onAddRow, onAddColumn, onDeleteRows, languages, end } = props;
  const { query, onQuery } = props;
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
            <button
              type="button"
              className="btn small"
              aria-haspopup="dialog"
              onClick={(e) => onAddColumn(e.currentTarget.getBoundingClientRect())}
            >
              <Icon of={Plus} size={14} />
              {t("table.addColumn")}
            </button>
          )}
        </>
      )}
      {editable && selectedRows > 0 && (
        <button type="button" className="btn small" onClick={onDeleteRows}>
          <Icon of={Trash} size={14} />
          <span className="tb-label">{t("table.deleteRows", { count: selectedRows })}</span>
        </button>
      )}
      <label className="tg-search">
        <Icon of={Search} size={14} />
        <input
          type="search"
          value={query}
          placeholder={t("table.find")}
          aria-label={t("table.find")}
          onChange={(e) => onQuery(e.target.value)}
        />
      </label>
      {languages}
      <ToolbarOverflow align="end">{end}</ToolbarOverflow>
    </div>
  );
}
