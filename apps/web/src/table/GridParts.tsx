import type { Column, LocaleRequest, Row, Scalar } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { CellInput } from "./CellInput";
import { cellView } from "./cellText";
import { COLUMN_TYPE_ICONS } from "./columnIcons";
import type { Cursor } from "./gridKeys";

export function HeaderCell({
  column,
  locales,
  onMenu,
}: {
  column: Column;
  locales: string[];
  onMenu(anchor: DOMRect): void;
}) {
  const { t } = useI18n();
  return (
    <th scope="col" className={`tg-${column.type}`}>
      <button
        type="button"
        className="tg-head"
        aria-haspopup="menu"
        title={t("table.columnMenu")}
        onClick={(e) => onMenu(e.currentTarget.getBoundingClientRect())}
      >
        <span className="tg-type" title={t(`table.type.${column.type}`)}>
          <Icon of={COLUMN_TYPE_ICONS[column.type]} size={13} />
        </span>
        {column.name}
        {column.translatable && <span className="tg-locales">{locales.join(" · ")}</span>}
      </button>
    </th>
  );
}

/** The cell being edited: what it started with and how editing ends. */
export interface Editing {
  initial: string;
  commit(text: string, move: "Enter" | "Tab" | "blur", shift: boolean): void;
  cancel(): void;
}

interface RowProps {
  row: Row;
  index: number;
  columns: Column[];
  req: LocaleRequest;
  cursor: Cursor | null;
  editing: Editing | null;
  onPick(cursor: Cursor, edit: boolean): void;
}

export function BodyRow({ row, index, columns, req, cursor, editing, onPick }: RowProps) {
  return (
    <tr>
      <th scope="row" className="tg-num">
        {index + 1}
      </th>
      {columns.map((column, col) => {
        const { text, missing } = cellView(row.cells[column.id], column, req);
        const current = cursor?.row === index && cursor.col === col;
        const classes = [`tg-${column.type}`, missing && "tg-missing", current && "tg-cur"];
        return (
          <td
            key={column.id}
            role="gridcell"
            className={classes.filter(Boolean).join(" ")}
            aria-selected={current}
            onClick={() => onPick({ row: index, col }, false)}
            onDoubleClick={() => onPick({ row: index, col }, true)}
          >
            {current && editing ? (
              <CellInput
                initial={editing.initial}
                onCommit={editing.commit}
                onCancel={editing.cancel}
              />
            ) : (
              text
            )}
          </td>
        );
      })}
    </tr>
  );
}

export type SetCell = (rowId: string, columnId: string, value: Scalar) => void;
