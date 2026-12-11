import { Trash2 } from "lucide-react";
import type { LocaleRequest, Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { MenuButton } from "../ui/MenuButton";
import { cellView } from "./cellText";

interface Props {
  table: Table;
  req: LocaleRequest;
  onRestore(rowIds: string[]): void;
  onEmpty(): void;
}

/** A row's label in the trash: its first filled cell. */
function rowLabel(table: Table, index: number, req: LocaleRequest): string {
  const row = table.trash[index]!;
  for (const column of table.columns) {
    const { text } = cellView(row.cells[column.id], column, req);
    if (text) return text;
  }
  return "—";
}

/** Deleted rows of the table: restore one or all, or empty the trash. */
export function TrashMenu({ table, req, onRestore, onEmpty }: Props) {
  const { t } = useI18n();
  const count = table.trash.length;
  return (
    <MenuButton
      icon={Trash2}
      label={t("table.trash", { count })}
      iconOnly
      badge={count}
      disabled={count === 0}
      items={[
        ...table.trash.map((row, i) => ({
          label: rowLabel(table, i, req),
          title: t("table.restore"),
          run: () => onRestore([row.id]),
        })),
        {
          label: t("table.restoreAll"),
          run: () => onRestore(table.trash.map((r) => r.id)),
          separated: true,
        },
        { label: t("table.emptyTrash"), run: onEmpty, danger: true },
      ]}
    />
  );
}
