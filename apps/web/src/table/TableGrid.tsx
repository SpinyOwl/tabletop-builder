import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { Column, LocaleRequest, Table } from "@ttb/core";
import { BodyRow, HeaderCell, type SetCell } from "./GridParts";
import { useGridKeys } from "./useGridKeys";

const ROW_HEIGHT = 30;

interface Props {
  table: Table;
  req: LocaleRequest;
  locales: string[];
  label: string;
  onSetCell: SetCell;
  onUndo(redo: boolean): void;
  onColumnMenu(column: Column, anchor: DOMRect): void;
}

/** The rows of a table as an editable spreadsheet grid; only visible rows are rendered. */
export function TableGrid({ table, req, locales, label, onSetCell, onUndo, onColumnMenu }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line react-hooks/incompatible-library -- the grid re-renders on scroll by design
  const virtual = useVirtualizer({
    count: table.rows.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
    initialRect: { width: 0, height: 600 },
  });
  const reveal = (row: number) => {
    virtual.scrollToIndex(row);
    scroller.current?.focus();
  };
  const { cursor, editing, onKeyDown, pick } = useGridKeys({
    table,
    req,
    onSetCell,
    onUndo,
    reveal,
  });
  const items = virtual.getVirtualItems();
  const top = items[0]?.start ?? 0;
  const bottom = virtual.getTotalSize() - (items.at(-1)?.end ?? 0);
  const span = table.columns.length + 1;

  return (
    <div className="tg-scroll" ref={scroller} tabIndex={0} onKeyDown={onKeyDown}>
      <table className="tg" role="grid" aria-label={label} aria-rowcount={table.rows.length + 1}>
        <thead>
          <tr>
            <th scope="col" className="tg-num">
              #
            </th>
            {table.columns.map((column) => (
              <HeaderCell
                key={column.id}
                column={column}
                locales={locales}
                onMenu={(anchor) => onColumnMenu(column, anchor)}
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
              key={table.rows[item.index]!.id}
              row={table.rows[item.index]!}
              index={item.index}
              columns={table.columns}
              req={req}
              cursor={cursor}
              editing={editing}
              onPick={pick}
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
