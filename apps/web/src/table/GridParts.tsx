import { ArrowDown, ArrowUp, Equal, Filter } from "lucide-react";
import { isOffChoice, type Column, type LocaleRequest, type Row } from "@ttb/core";
import type { PointerEventHandler } from "react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { CellContent } from "./CellContent";
import { CellInput } from "./CellInput";
import { cellView, ownValue } from "./cellText";
import { COLUMN_TYPE_ICONS } from "./columnIcons";
import { inRange, type CellRange, type Cursor } from "./gridKeys";
import type { RowPick } from "./useRowSelection";
import type { useRowDrag } from "./useRowDrag";
import { RowNumber, type RowActions } from "./RowMenu";

export function HeaderCell({
  column,
  locales,
  same,
  shown,
  sorted,
  filtered,
  onMenu,
  onResizeStart,
  onFit,
}: {
  column: Column;
  locales: string[];
  /** The tab's rows are ordered by this column: "up" ascending, "down" descending. */
  sorted: "up" | "down" | null;
  /** The tab hides rows by a filter on this column. */
  filtered: boolean;
  /** Shows one value in every language although the shown one isn't the default. */
  same: boolean;
  shown: string;
  onMenu(anchor: DOMRect): void;
  /** Dragging the right edge sets the width; a double-click fits the content. */
  onResizeStart: PointerEventHandler<HTMLElement>;
  onFit(): void;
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
        {column.translatable && (
          <span className="tg-locales">{locales.map((l) => l.toUpperCase()).join(" ")}</span>
        )}
        {same && (
          <span
            className="tg-locales tg-same-tag"
            title={t("table.sameForAllHint", { code: shown.toUpperCase() })}
          >
            <Icon of={Equal} size={11} />
            {t("table.sameForAll")}
          </span>
        )}
        {sorted && (
          <span
            className="tg-view-mark"
            title={t(sorted === "up" ? "table.sortUp" : "table.sortDown")}
          >
            <Icon of={sorted === "up" ? ArrowUp : ArrowDown} size={12} />
          </span>
        )}
        {filtered && (
          <span className="tg-view-mark" title={t("table.filter")}>
            <Icon of={Filter} size={12} />
          </span>
        )}
      </button>
      <span
        className="tg-resize"
        role="separator"
        aria-orientation="vertical"
        aria-label={t("table.resize", { name: column.name })}
        title={t("table.resizeHint")}
        onPointerDown={onResizeStart}
        onDoubleClick={onFit}
      />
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
  /** Columns that show one value in every language: drawn muted. */
  same: ReadonlySet<string>;
  cursor: Cursor | null;
  /** Picked block of more than one cell, if any. */
  range: CellRange | null;
  editing: Editing | null;
  selected: boolean;
  /** `extend`: stretch the picked block to this cell instead of starting a new one. */
  onPick(cursor: Cursor, edit: boolean, extend?: boolean): void;
  onPickRow(index: number, pick: RowPick): void;
  /** Dragging the row number moves the row. */
  drag: ReturnType<typeof useRowDrag>;
  /** Insert next to the row or delete it, from the row-number menu; absent when read-only. */
  rowActions: RowActions | null;
}

export function BodyRow(props: RowProps) {
  const { row, index, number, columns, req, same, cursor, range, editing, selected } = props;
  const { onPick, onPickRow, drag, rowActions } = props;
  const { t } = useI18n();
  const codes = { code: req.locale.toUpperCase(), fallback: req.fallback.toUpperCase() };
  return (
    <tr
      className={[selected && "tg-sel", drag.markOf(row.id)].filter(Boolean).join(" ") || undefined}
      aria-selected={selected}
      {...drag.target(row.id)}
    >
      <RowNumber
        number={number}
        actions={rowActions}
        handlers={{
          ...drag.source(row.id),
          onMouseDown: (e) => e.shiftKey && e.preventDefault(),
          onClick: (e) => onPickRow(index, { range: e.shiftKey, toggle: e.ctrlKey || e.metaKey }),
        }}
      />
      {columns.map((column, col) => {
        const { text, missing } = cellView(row.cells[column.id], column, req);
        const current = cursor?.row === index && cursor.col === col;
        const muted = same.has(column.id);
        const off = isOffChoice(column, ownValue(row.cells[column.id], req.locale));
        const classes = [
          `tg-${column.type}`,
          (missing || off) && "tg-missing",
          muted && "tg-same",
          current && "tg-cur",
          inRange(range, index, col) && "tg-in-range",
        ];
        const hint = off
          ? t("table.offChoice", { value: text })
          : missing
            ? t("table.missingHint", codes)
            : muted
              ? t("table.sameForAllHint", codes)
              : undefined;
        return (
          <td
            key={column.id}
            role="gridcell"
            className={classes.filter(Boolean).join(" ")}
            aria-selected={current}
            title={hint}
            onMouseDown={(e) => {
              if (e.button !== 0 || (current && editing)) return;
              if (e.shiftKey) e.preventDefault();
              onPick({ row: index, col }, false, e.shiftKey);
            }}
            onMouseEnter={(e) => e.buttons === 1 && onPick({ row: index, col }, false, true)}
            onDoubleClick={() => onPick({ row: index, col }, true)}
          >
            {current && editing ? (
              <CellInput
                column={column}
                initial={editing.initial}
                onCommit={editing.commit}
                onCancel={editing.cancel}
              />
            ) : (
              <CellContent column={column} text={text} />
            )}
          </td>
        );
      })}
    </tr>
  );
}
