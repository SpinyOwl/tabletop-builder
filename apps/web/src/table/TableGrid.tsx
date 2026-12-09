import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { Column, LocaleRequest, Row, Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { cellView } from "./cellText";
import { COLUMN_TYPE_ICONS } from "./columnIcons";

const ROW_HEIGHT = 30;

interface Props {
  table: Table;
  req: LocaleRequest;
  locales: string[];
}

function HeaderCell({ column, locales }: { column: Column; locales: string[] }) {
  const { t } = useI18n();
  return (
    <th scope="col" className={`tg-${column.type}`}>
      <span className="tg-type" title={t(`table.type.${column.type}`)}>
        <Icon of={COLUMN_TYPE_ICONS[column.type]} size={13} />
      </span>
      {column.name}
      {column.translatable && <span className="tg-locales">{locales.join(" · ")}</span>}
    </th>
  );
}

function BodyRow({ row, index, table, req }: { row: Row; index: number } & Omit<Props, "locales">) {
  return (
    <tr>
      <th scope="row" className="tg-num">
        {index + 1}
      </th>
      {table.columns.map((column) => {
        const { text, missing } = cellView(row.cells[column.id], column, req);
        return (
          <td key={column.id} className={`tg-${column.type}${missing ? " tg-missing" : ""}`}>
            {text}
          </td>
        );
      })}
    </tr>
  );
}

/** The rows of a table as a spreadsheet grid; only the visible rows are rendered. */
export function TableGrid({ table, req, locales }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line react-hooks/incompatible-library -- the grid re-renders on scroll by design
  const virtual = useVirtualizer({
    count: table.rows.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
    initialRect: { width: 0, height: 600 },
  });
  const items = virtual.getVirtualItems();
  const top = items[0]?.start ?? 0;
  const bottom = virtual.getTotalSize() - (items.at(-1)?.end ?? 0);
  const span = table.columns.length + 1;

  return (
    <div className="tg-scroll" ref={scroller}>
      <table className="tg" aria-rowcount={table.rows.length + 1}>
        <thead>
          <tr>
            <th scope="col" className="tg-num">
              #
            </th>
            {table.columns.map((column) => (
              <HeaderCell key={column.id} column={column} locales={locales} />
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
              table={table}
              req={req}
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
