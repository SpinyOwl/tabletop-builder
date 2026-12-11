import { useCallback, useState } from "react";
import type { Column, LocaleRequest, Row } from "@ttb/core";
import { readSetting, writeSetting } from "../app/settings";
import { cellText, compareByColumn } from "./cellOrder";

export interface TableSort {
  column: string;
  descending: boolean;
}

/** How the table tab shows rows; kept per table in this browser, never changes the data. */
export interface TableView {
  sort: TableSort | null;
  /** Column id → text its cells must contain. */
  filters: Record<string, string>;
  /** Column id → width in CSS pixels, set by dragging the header edge. */
  widths: Record<string, number>;
  /** The first column stays in place while scrolling sideways. */
  frozen: boolean;
}

export const PLAIN_VIEW: TableView = { sort: null, filters: {}, widths: {}, frozen: false };

/** Entries of a stored record whose values pass `keep`. */
function entriesOf<T>(value: unknown, keep: (v: unknown) => v is T): Record<string, T> {
  const entries = Object.entries((value ?? {}) as Record<string, unknown>);
  return Object.fromEntries(entries.filter((e): e is [string, T] => keep(e[1])));
}

const isText = (v: unknown): v is string => typeof v === "string" && v !== "";
const isWidth = (v: unknown): v is number => typeof v === "number" && v > 0;

function isSort(value: unknown): value is TableSort {
  const sort = value as Partial<TableSort> | null;
  return typeof sort?.column === "string" && typeof sort.descending === "boolean";
}

/** Stored view, with anything missing or broken dropped. */
export function parseView(raw: string | null): TableView {
  try {
    const stored = JSON.parse(raw ?? "{}") as Partial<Record<keyof TableView, unknown>>;
    return {
      sort: isSort(stored.sort) ? stored.sort : null,
      filters: entriesOf(stored.filters, isText),
      widths: entriesOf(stored.widths, isWidth),
      frozen: stored.frozen === true,
    };
  } catch {
    return PLAIN_VIEW;
  }
}

/** Rows the view keeps, in its order; filters and sort on deleted columns are ignored. */
export function viewRows(
  rows: readonly Row[],
  columns: readonly Column[],
  req: LocaleRequest,
  view: TableView,
): readonly Row[] {
  const byId = (id: string) => columns.find((c) => c.id === id);
  const tests = Object.entries(view.filters).flatMap(([id, text]) => {
    const column = byId(id);
    const needle = text.toLocaleLowerCase(req.locale);
    return column
      ? [(row: Row) => cellText(row, column, req).toLocaleLowerCase(req.locale).includes(needle)]
      : [];
  });
  const kept = tests.length ? rows.filter((row) => tests.every((test) => test(row))) : rows;
  const column = view.sort && byId(view.sort.column);
  if (!column) return kept;
  const compare = compareByColumn(column, req);
  const sign = view.sort!.descending ? -1 : 1;
  return [...kept].sort((a, b) => sign * compare(a, b));
}

/** Filters that apply to a column still in the table. */
export function activeFilters(view: TableView, columns: readonly Column[]): number {
  return Object.keys(view.filters).filter((id) => columns.some((c) => c.id === id)).length;
}

const keyOf = (tableId: string) => `table-view:${tableId}`;

/** The table tab's sort, filters and column widths, remembered in this browser. */
export function useTableView(tableId: string) {
  const [view, setView] = useState(() => parseView(readSetting(keyOf(tableId))));
  const update = useCallback(
    (change: (view: TableView) => TableView) =>
      setView((current) => {
        const next = change(current);
        writeSetting(keyOf(tableId), JSON.stringify(next));
        return next;
      }),
    [tableId],
  );
  return {
    view,
    sortBy: (sort: TableSort | null) => update((v) => ({ ...v, sort })),
    filter: (columnId: string, text: string) =>
      update((v) => {
        const others = Object.entries(v.filters).filter(([id]) => id !== columnId);
        const own = text.trim() ? [[columnId, text.trim()]] : [];
        return { ...v, filters: Object.fromEntries([...others, ...own]) };
      }),
    setWidth: (columnId: string, width: number) =>
      update((v) => ({ ...v, widths: { ...v.widths, [columnId]: width } })),
    setFrozen: (frozen: boolean) => update((v) => ({ ...v, frozen })),
    /** Clears sort and filters; widths and the frozen column stay. */
    reset: () => update((v) => ({ ...v, sort: null, filters: {} })),
  };
}
