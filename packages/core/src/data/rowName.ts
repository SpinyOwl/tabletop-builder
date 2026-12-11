import type { Column, Row, Table } from "../model/data";
import { cellValue, type LocaleRequest } from "../locale/localize";

/** Column names that read as "the name of the row", compared case-insensitively. */
const NAME_COLUMNS = new Set(["name", "title", "имя", "название"]);

/** The column that names a row: one called like "Name", else the first text column, else the first. */
export function nameColumn(table: Table): Column | undefined {
  const { columns } = table;
  return (
    columns.find((c) => NAME_COLUMNS.has(c.name.trim().toLowerCase())) ??
    columns.find((c) => c.type === "text") ??
    columns[0]
  );
}

/** Column names read as "how many copies", compared case-insensitively. */
const COPIES_COLUMNS = new Set(["count", "copies", "qty", "копии", "кол-во", "количество"]);

/** The number column that says how many copies a row makes, by its name ("Count", "Копии"). */
export function copiesColumn(table: Table): Column | undefined {
  return table.columns.find(
    (c) => c.type === "number" && COPIES_COLUMNS.has(c.name.trim().toLowerCase()),
  );
}

/** The row's name in the requested language; undefined when its name cell is empty. */
export function rowName(table: Table, row: Row, req: LocaleRequest): string | undefined {
  const column = nameColumn(table);
  if (!column) return undefined;
  const { value } = cellValue(row, column, req);
  const text = value === null ? "" : String(value).trim();
  return text || undefined;
}
