import type { Column, LocaleRequest, Row } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { CellInput } from "./CellInput";
import { cellView } from "./cellText";
import { COLUMN_TYPE_ICONS } from "./columnIcons";
import type { Cursor } from "./gridKeys";
import type { RowPick } from "./useRowSelection";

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
  /** Position among the shown rows, and the row's number in the whole table. */
  index: number;
  number: number;
  columns: Column[];
  req: LocaleRequest;
  cursor: Cursor | null;
  editing: Editing | null;
  selected: boolean;
  onPick(cursor: Cursor, edit: boolean): void;
  onPickRow(index: number, pick: RowPick): void;
}

export function BodyRow(props: RowProps) {
  const { row, index, number, columns, req, cursor, editing, selected, onPick, onPickRow } = props;
  return (
    <tr className={selected ? "tg-sel" : undefined} aria-selected={selected}>
      <th
        scope="row"
        className="tg-num"
        onMouseDown={(e) => e.shiftKey && e.preventDefault()}
        onClick={(e) => onPickRow(index, { range: e.shiftKey, toggle: e.ctrlKey || e.metaKey })}
      >
        {number}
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
