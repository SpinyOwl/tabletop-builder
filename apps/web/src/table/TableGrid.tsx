import { useEffect, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { Column, LocaleRequest, Row, Table } from "@ttb/core";
import { BodyRow, HeaderCell } from "./GridParts";
import { useGridKeys } from "./useGridKeys";
import { useRowMoves } from "./useRowDrag";
import type { RowPick } from "./useRowSelection";
import type { TableView } from "./tableView";
import { fitWidth, NUMBER_COLUMN_WIDTH, useColumnResize } from "./columnWidths";
import type { TableActions } from "./useTableActions";

const ROW_HEIGHT = 30;

interface Props {
  table: Table;
  /** Rows to show: all, or the ones a filter keeps. */
  rows: readonly Row[];
  req: LocaleRequest;
  locales: string[];
  /** Columns that show one value in every language. */
  same: ReadonlySet<string>;
  label: string;
  actions: TableActions;
  selected: readonly string[];
  onPickRow(index: number, pick: RowPick): void;
  /** Sort and filters, marked in the column headers; column widths; the frozen first column. */
  view: TableView;
  onWidth(columnId: string, width: number): void;
  onColumnMenu(column: Column, anchor: DOMRect): void;
  /** Row to scroll to and pick once, e.g. from the Translations tab (?row=<id>). */
  focusRow?: string | null | undefined;
}

/** Column widths of the fixed table layout, row numbers first. */
function GridColumns({ ids, widths }: { ids: string[]; widths: number[] }) {
  return (
    <colgroup>
      <col style={{ width: NUMBER_COLUMN_WIDTH }} />
      {ids.map((id, i) => (
        <col key={id} style={{ width: widths[i] }} />
      ))}
    </colgroup>
  );
}

/** Scrolls to the row named in the address (?row=<id>) and picks it, once per id. */
function useFocusRow(
  focusRow: string | null | undefined,
  rows: readonly Row[],
  virtual: { scrollToIndex(index: number, options?: { align: "center" }): void },
  onPickRow: (index: number, pick: RowPick) => void,
) {
  const focused = useRef<string | null>(null);
  useEffect(() => {
    if (!focusRow || focused.current === focusRow) return;
    const index = rows.findIndex((r) => r.id === focusRow);
    if (index < 0) return;
    focused.current = focusRow;
    virtual.scrollToIndex(index, { align: "center" });
    onPickRow(index, { range: false, toggle: false });
  }, [focusRow, rows, virtual, onPickRow]);
}

/** The rows of a table as an editable spreadsheet grid; only visible rows are rendered. */
export function TableGrid(props: Props) {
  const { table, rows, req, locales, same, label, actions, selected, onPickRow } = props;
  const { view, onWidth, onColumnMenu } = props;
  // In a sorted view the shown order isn't the table's, so rows can't be moved there.
  const { drag, rowActions } = useRowMoves(table, actions, !!view.sort);
  const grid = useRef<HTMLTableElement>(null);
  const resize = useColumnResize(onWidth);
  const widths = table.columns.map((column) => resize.widthOf(column, view.widths));
  const total = widths.reduce((sum, w) => sum + w, NUMBER_COLUMN_WIDTH);
  const { focusRow } = props;
  const scroller = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line react-hooks/incompatible-library -- the grid re-renders on scroll by design
  const virtual = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
    initialRect: { width: 0, height: 600 },
  });
  const reveal = (row: number) => {
    virtual.scrollToIndex(row);
    scroller.current?.focus();
  };
  const { cursor, range, editing, onKeyDown, onPaste, onCopy, pick } = useGridKeys({
    table,
    rows,
    req,
    actions,
    selected,
    reveal,
  });
  useFocusRow(focusRow, rows, virtual, onPickRow);
  const items = virtual.getVirtualItems();
  const top = items[0]?.start ?? 0;
  const bottom = virtual.getTotalSize() - (items.at(-1)?.end ?? 0);
  const span = table.columns.length + 1;
  const numberOf = (row: Row) => table.rows.indexOf(row) + 1;

  return (
    <div
      className="tg-scroll"
      ref={scroller}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
      onCopy={(e) => onCopy(e)}
      onCut={(e) => onCopy(e, true)}
    >
      <table
        ref={grid}
        className={view.frozen ? "tg tg-frozen" : "tg"}
        role="grid"
        aria-label={label}
        aria-rowcount={rows.length + 1}
        style={{ width: total }}
      >
        <GridColumns ids={table.columns.map((c) => c.id)} widths={widths} />
        <thead>
          <tr>
            <th scope="col" className="tg-num">
              #
            </th>
            {table.columns.map((column, i) => (
              <HeaderCell
                key={column.id}
                column={column}
                locales={locales}
                same={same.has(column.id)}
                shown={req.locale}
                sorted={
                  view.sort?.column === column.id ? (view.sort.descending ? "down" : "up") : null
                }
                filtered={column.id in view.filters}
                onMenu={(anchor) => onColumnMenu(column, anchor)}
                onResizeStart={resize.start(column.id, widths[i]!)}
                onFit={() => grid.current && onWidth(column.id, fitWidth(grid.current, i))}
              />
            ))}
          </tr>
        </thead>
        <tbody>
          {top > 0 && (
            <tr aria-hidden style={{ height: top }}>
              <td colSpan={span} />
            </tr>
          )}
          {items.map((item) => (
            <BodyRow
              key={rows[item.index]!.id}
              row={rows[item.index]!}
              index={item.index}
              number={numberOf(rows[item.index]!)}
              columns={table.columns}
              req={req}
              same={same}
              cursor={cursor}
              range={range}
              editing={editing}
              selected={selected.includes(rows[item.index]!.id)}
              onPick={pick}
              onPickRow={onPickRow}
              drag={drag}
              rowActions={rowActions(rows[item.index]!)}
            />
          ))}
          {bottom > 0 && (
            <tr aria-hidden style={{ height: bottom }}>
              <td colSpan={span} />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
