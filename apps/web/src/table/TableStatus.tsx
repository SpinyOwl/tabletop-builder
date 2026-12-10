import type { Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { formatDate } from "../ui/format";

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

/** Status bar of the table tab: source, rows, columns. */
export function TableStatus({ table }: { table: Table }) {
  const { t } = useI18n();
  return (
    <div className="statusbar">
      <span>{useSourceName(table)}</span>
      <span>{t("table.rowCount", { count: table.rows.length })}</span>
      <span>{t("table.columnCount", { count: table.columns.length })}</span>
    </div>
  );
}
