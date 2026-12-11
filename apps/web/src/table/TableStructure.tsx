import type { Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { StructureList } from "../workbench/structure/StructureList";
import { COLUMN_TYPE_ICONS } from "./columnIcons";

/** Brings a column's header into view and focuses its menu button. */
function showColumn(index: number) {
  // The first header cell is the row number.
  const head = document.querySelector<HTMLElement>(
    `.table-view .tg thead th:nth-child(${index + 2}) .tg-head`,
  );
  head?.scrollIntoView({ block: "nearest", inline: "nearest" });
  head?.focus();
}

/** A table tab's structure: its columns with their types. */
export function TableStructure({ table }: { table: Table }) {
  const { t } = useI18n();
  return (
    <StructureList
      title={t("structure.columns")}
      empty={t("structure.noColumns")}
      items={table.columns.map((column, i) => ({
        key: column.id,
        label: column.name,
        hint: t(`table.type.${column.type}`),
        icon: COLUMN_TYPE_ICONS[column.type],
        onPick: () => showColumn(i),
      }))}
    />
  );
}
