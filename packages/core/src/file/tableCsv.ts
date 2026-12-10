import type { Localized, Scalar } from "../model/common";
import type { Column, Row, Table } from "../model/data";
import { columnHeaders, groupCell, groupHeaders, type HeaderGroup } from "../locale/columns";
import { csvRecords, formatCsv, type CsvSource } from "./csv";

/** Header of the first CSV column, which holds row ids. */
export const ROW_ID_HEADER = "#id";

interface Locales {
  locales: string[];
  defaultLocale: string;
}

function formatScalar(value: Scalar | undefined): string {
  return value === null || value === undefined ? "" : String(value);
}

function cellFields(column: Column, cell: Localized | undefined, l: Locales): string[] {
  const isMap = typeof cell === "object" && cell !== null;
  if (column.translatable) {
    const values: Record<string, Scalar> = isMap ? cell : { [l.defaultLocale]: cell ?? null };
    return l.locales.map((locale) => formatScalar(values[locale]));
  }
  return [formatScalar(isMap ? cell[l.defaultLocale] : cell)];
}

/** Rows of a table as CSV; translatable columns become "Name@ru", "Name@en". */
export function tableToCsv(table: Table, l: Locales): string {
  const header = [
    ROW_ID_HEADER,
    ...table.columns.flatMap((c) => columnHeaders(c.name, c.translatable, l.locales)),
  ];
  const records = table.rows.map((row) => [
    row.id,
    ...table.columns.flatMap((c) => cellFields(c, row.cells[c.id], l)),
  ]);
  return formatCsv([header, ...records]);
}

function coerce(text: Scalar, type: Column["type"]): Scalar {
  if (typeof text !== "string") return text;
  if (type === "number" && text.trim() !== "" && Number.isFinite(Number(text))) {
    return Number(text);
  }
  if (type === "bool" && /^(true|false)$/i.test(text)) return text.toLowerCase() === "true";
  return text;
}

/** Drops empty values, so an empty CSV field leaves the cell unset. */
function cellValue(group: HeaderGroup, record: string[], column: Column, l: Locales) {
  const raw = groupCell(group, record, l.defaultLocale);
  if (typeof raw !== "object" || raw === null) {
    return raw === "" || raw === null ? undefined : coerce(raw, column.type);
  }
  const entries = Object.entries(raw).filter(([, v]) => v !== "" && v !== null);
  if (entries.length === 0) return undefined;
  return Object.fromEntries(entries.map(([k, v]) => [k, coerce(v, column.type)]));
}

/** Matches header groups to the table's columns by name, in column order. */
function bindColumns(columns: Column[], groups: HeaderGroup[]): [Column, HeaderGroup][] {
  const byName = new Map(groups.map((g) => [g.name, g]));
  return columns.flatMap((column) => {
    const group = byName.get(column.name);
    byName.delete(column.name);
    return group ? [[column, group] as [Column, HeaderGroup]] : [];
  });
}

/**
 * Reads rows written by `tableToCsv` back into the table's columns. Headers
 * that match no column are ignored; a row without an id gets `makeId()`.
 */
export function rowsFromCsv(
  source: CsvSource,
  columns: Column[],
  l: Locales,
  makeId: () => string,
): Row[] {
  const [header = [], ...records] = csvRecords(source);
  const idIndex = header.indexOf(ROW_ID_HEADER);
  const bound = bindColumns(columns, groupHeaders(header));
  return records.map((record) => {
    const cells: Row["cells"] = {};
    for (const [column, group] of bound) {
      const value = cellValue(group, record, column, l);
      if (value !== undefined) cells[column.id] = value;
    }
    return { id: (idIndex >= 0 && record[idIndex]) || makeId(), cells };
  });
}
