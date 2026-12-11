import { newId } from "../model/factory";
import type { Column, ColumnType, Row, Table } from "../model/data";
import type { Localized, Scalar } from "../model/common";
import { nextNumberedName } from "../model/tree";

/**
 * Edits of one table. They mutate the table in place, so they fit an immer
 * recipe of the project store and keep undo working.
 */

function withoutCell(cells: Row["cells"], columnId: string): Row["cells"] {
  return Object.fromEntries(Object.entries(cells).filter(([id]) => id !== columnId));
}

function moveItem<T>(list: T[], from: number, to: number): void {
  if (from < 0) return;
  const [item] = list.splice(from, 1);
  list.splice(Math.max(0, Math.min(to, list.length)), 0, item!);
}

/** Adds an empty row (or one with the given cells) at `at`, at the end by default. */
export function addRow(table: Table, cells: Row["cells"] = {}, at = table.rows.length): Row {
  const row: Row = { id: newId("r"), cells };
  table.rows.splice(at, 0, row);
  return row;
}

/** Adds a column at `at` (at the end by default) with a name not used in the table yet, e.g. "Column 2". */
export function addColumn(
  table: Table,
  name: string,
  type: ColumnType = "text",
  at = table.columns.length,
): Column {
  const taken = new Set(table.columns.map((c) => c.name));
  const column: Column = {
    id: newId("col"),
    name: taken.has(name) ? nextNumberedName(name, taken) : name,
    type,
    translatable: false,
  };
  table.columns.splice(at, 0, column);
  return column;
}

/** Per-language values of a cell; a plain value counts as `plainLocale` text. */
export function languageValues(
  cell: Localized | undefined,
  plainLocale: string,
): Record<string, Scalar> {
  if (cell !== null && typeof cell === "object") return cell;
  return cell === undefined || cell === null || cell === "" ? {} : { [plainLocale]: cell };
}

/** The language a translatable cell is written in; a plain value already there counts as `plainLocale`. */
export interface CellLanguage {
  locale: string;
  plainLocale?: string | undefined;
}

/** Sets a cell; with `language`, writes one language of a translatable cell. */
export function setCell(
  table: Table,
  rowId: string,
  columnId: string,
  value: Scalar,
  language?: CellLanguage,
): void {
  const row = table.rows.find((r) => r.id === rowId);
  if (!row) return;
  if (!language) {
    row.cells[columnId] = value;
    return;
  }
  const { locale, plainLocale = locale } = language;
  row.cells[columnId] = { ...languageValues(row.cells[columnId], plainLocale), [locale]: value };
}

export function renameColumn(table: Table, columnId: string, name: string): void {
  const column = table.columns.find((c) => c.id === columnId);
  if (column) column.name = name;
}

export function moveColumn(table: Table, columnId: string, to: number): void {
  moveItem(
    table.columns,
    table.columns.findIndex((c) => c.id === columnId),
    to,
  );
}

export function moveRow(table: Table, rowId: string, to: number): void {
  moveItem(
    table.rows,
    table.rows.findIndex((r) => r.id === rowId),
    to,
  );
}

/** Removes a column and its cells, in live rows and in the trash. */
export function deleteColumn(table: Table, columnId: string): void {
  table.columns = table.columns.filter((c) => c.id !== columnId);
  for (const row of [...table.rows, ...table.trash]) row.cells = withoutCell(row.cells, columnId);
  if (table.key === columnId) delete table.key;
}

function takeRows(from: Row[], ids: ReadonlySet<string>): { kept: Row[]; taken: Row[] } {
  const kept: Row[] = [];
  const taken: Row[] = [];
  for (const row of from) (ids.has(row.id) ? taken : kept).push(row);
  return { kept, taken };
}

/** Moves rows to the table's trash, where they can be restored from. */
export function deleteRows(table: Table, rowIds: Iterable<string>): void {
  const { kept, taken } = takeRows(table.rows, new Set(rowIds));
  table.rows = kept;
  table.trash.push(...taken);
}

/** Brings rows back from the trash to the end of the table. */
export function restoreRows(table: Table, rowIds: Iterable<string>): void {
  const { kept, taken } = takeRows(table.trash, new Set(rowIds));
  table.trash = kept;
  table.rows.push(...taken);
}

export function emptyTrash(table: Table): void {
  table.trash = [];
}

/** Every cell of a column, in live rows and in the trash, rewritten by `map`. */
export function mapColumnCells(
  table: Table,
  columnId: string,
  map: (cell: Localized | undefined) => Localized | undefined,
): void {
  for (const row of [...table.rows, ...table.trash]) {
    const next = map(row.cells[columnId]);
    if (next === undefined) row.cells = withoutCell(row.cells, columnId);
    else row.cells[columnId] = next;
  }
}
