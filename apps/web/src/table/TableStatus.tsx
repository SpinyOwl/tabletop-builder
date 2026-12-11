import { RotateCcw } from "lucide-react";
import type { Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { formatDate } from "../ui/format";
import { Icon } from "../ui/Icon";
import { activeFilters, type TableView } from "./tableView";

/** Where the rows come from: the imported file, the linked sheet, else the table's name. */
function useSourceName(table: Table): string {
  const { t, locale } = useI18n();
  const { source } = table;
  if (source.kind === "csv" || source.kind === "xlsx") return source.fileName;
  if (source.kind === "gsheet") {
    const when = source.refreshedAt ? formatDate(source.refreshedAt, locale) : "—";
    return t("sheet.status", { when });
  }
  return table.name;
}

interface Props {
  table: Table;
  /** Rows the search and filters keep. */
  shown: number;
  view: TableView;
  onResetView(): void;
}

/** Sort column and filter count, with a button that clears them; nothing when the view is plain. */
function ViewSummary({ table, view, onResetView }: Omit<Props, "shown">) {
  const { t } = useI18n();
  const sorted = table.columns.find((c) => c.id === view.sort?.column);
  const filters = activeFilters(view, table.columns);
  if (!sorted && filters === 0) return null;
  const arrow = view.sort?.descending ? "↓" : "↑";
  return (
    <>
      {sorted && <span>{t("table.sortedBy", { name: sorted.name, arrow })}</span>}
      {filters > 0 && <span>{t("table.filtered", { count: filters })}</span>}
      <button
        type="button"
        className="sb-btn"
        title={t("table.resetViewHint")}
        onClick={onResetView}
      >
        <Icon of={RotateCcw} size={12} />
        {t("table.resetView")}
      </button>
    </>
  );
}

/** Status bar of the table tab: source, rows (and how many are shown), columns, the view. */
export function TableStatus({ table, shown, view, onResetView }: Props) {
  const { t } = useI18n();
  const count = table.rows.length;
  return (
    <div className="statusbar">
      <span>{useSourceName(table)}</span>
      <span>
        {shown === count ? t("table.rowCount", { count }) : t("table.shownRows", { shown, count })}
      </span>
      <span>{t("table.columnCount", { count: table.columns.length })}</span>
      <ViewSummary table={table} view={view} onResetView={onResetView} />
    </div>
  );
}
