import { newId } from "../model/factory";
import type { Column, ColumnType, Row, Table } from "../model/data";
import { groupHeaders } from "../locale/columns";
import { csvRecords, type CsvSource } from "../file/csv";
import { ROW_ID_HEADER, rowsFromCsv } from "../file/tableCsv";

interface Locales {
  locales: string[];
  defaultLocale: string;
}

const NUMBER = /^-?\d+([.,]\d+)?$/;
const BOOL = /^(true|false)$/i;

/** Column type that fits every filled value of one CSV column. */
function guessType(values: string[]): ColumnType {
  const filled = values.filter((v) => v.trim() !== "");
  if (filled.length === 0) return "text";
  if (filled.every((v) => NUMBER.test(v.trim()))) return "number";
  if (filled.every((v) => BOOL.test(v.trim()))) return "bool";
  return "text";
}

/** Columns for CSV headers the table doesn't have yet ("Name@ru" + "Name@en" make one). */
function newColumns(source: CsvSource, existing: readonly Column[]): Column[] {
  const [header = [], ...records] = csvRecords(source);
  const known = new Set([ROW_ID_HEADER, ...existing.map((c) => c.name)]);
  return groupHeaders(header)
    .filter((g) => !known.has(g.name))
    .map((g) => ({
      id: newId("col"),
      name: g.name,
      type: guessType(records.flatMap((r) => [...g.sources.values()].map((i) => r[i] ?? ""))),
      translatable: g.translatable,
    }));
}

export type CsvImportMode = "merge" | "replace";

/** What an import would do, so it can be shown before it is applied. */
export interface CsvImportPlan {
  columns: Column[];
  rows: Row[];
  /** Rows dropped by "replace"; they go to the trash. */
  removed: Row[];
  added: number;
  changed: number;
}

const sameCells = (a: Row, b: Row) => JSON.stringify(a.cells) === JSON.stringify(b.cells);

/**
 * Plans reading a CSV into a table. Rows match by `#id`; "merge" updates and
 * adds rows, "replace" also drops rows missing from the file. New headers add columns.
 * `makeId` names rows that have no #id.
 */
export function planCsvImport(
  table: Table,
  source: CsvSource,
  l: Locales,
  mode: CsvImportMode,
  makeId: () => string = () => newId("r"),
): CsvImportPlan {
  const records = csvRecords(source);
  const columns = [...table.columns, ...newColumns(records, table.columns)];
  const incoming = rowsFromCsv(records, columns, l, makeId);
  const byId = new Map(table.rows.map((r) => [r.id, r]));
  const merged = incoming.map((row) => {
    const old = byId.get(row.id);
    return old && mode === "merge" ? { ...row, cells: { ...old.cells, ...row.cells } } : row;
  });
  const incomingIds = new Set(incoming.map((r) => r.id));
  const kept = mode === "merge" ? table.rows.filter((r) => !incomingIds.has(r.id)) : [];
  return {
    columns,
    rows: [...kept, ...merged],
    removed: mode === "replace" ? table.rows.filter((r) => !incomingIds.has(r.id)) : [],
    added: merged.filter((r) => !byId.has(r.id)).length,
    changed: merged.filter((r) => byId.has(r.id) && !sameCells(byId.get(r.id)!, r)).length,
  };
}

/** Applies a plan; removed rows go to the trash. The table keeps its source unless given one. */
export function applyCsvImport(table: Table, plan: CsvImportPlan, source?: Table["source"]): void {
  table.columns = plan.columns;
  table.rows = plan.rows;
  table.trash.push(...plan.removed);
  if (source) table.source = source;
}

/** A new table built from a CSV file or a spreadsheet sheet. */
export function tableFromCsv(
  name: string,
  file: { name: string; kind: "csv" | "xlsx" },
  source: CsvSource,
  l: Locales,
  at: string,
): Table {
  const table: Table = {
    id: newId("t"),
    name,
    columns: [],
    rows: [],
    source: { kind: "local" },
    trash: [],
  };
  applyCsvImport(table, planCsvImport(table, source, l, "replace"), {
    kind: file.kind,
    fileName: file.name,
    importedAt: at,
  });
  return table;
}
