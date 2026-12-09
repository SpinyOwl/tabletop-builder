import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import type { LocaleRequest, Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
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
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useDismiss(root, open, () => setOpen(false));
  const count = table.trash.length;
  const run = (action: () => void) => () => {
    action();
    setOpen(false);
  };

  return (
    <div className="menu-root" ref={root}>
      <button
        type="button"
        className="btn small"
        disabled={count === 0}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon of={Trash2} size={14} />
        {t("table.trash", { count })}
      </button>
      {open && (
        <div className="menu tg-trash" role="menu" aria-label={t("table.trash", { count })}>
          {table.trash.map((row, i) => (
            <button
              key={row.id}
              type="button"
              role="menuitem"
              className="menu-item"
              title={t("table.restore")}
              onClick={run(() => onRestore([row.id]))}
            >
              {rowLabel(table, i, req)}
            </button>
          ))}
          <div className="menu-sep" role="separator" />
          <button
            type="button"
            role="menuitem"
            className="menu-item"
            onClick={run(() => onRestore(table.trash.map((r) => r.id)))}
          >
            {t("table.restoreAll")}
          </button>
          <button type="button" role="menuitem" className="menu-item danger" onClick={run(onEmpty)}>
            {t("table.emptyTrash")}
          </button>
        </div>
      )}
    </div>
  );
}
