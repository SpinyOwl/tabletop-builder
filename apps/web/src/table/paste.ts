import { addRow, setCell, type CellLanguage, type Table } from "@ttb/core";
import { parseCellInput } from "./gridKeys";

/** A cell by row id and column position. */
export interface CellAt {
  rowId: string;
  col: number;
}

/** Rows of tab-separated text as copied from a spreadsheet; a trailing newline adds no row. */
export function parseTsv(text: string): string[][] {
  const lines = text.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
  return lines.map((line) => line.split("\t"));
}

/**
 * Writes a block of text cells from `at` down the rows in `order` (the rows
 * as shown, by id), adding rows at the end when the block runs past the last
 * one; columns past the last one are dropped.
 */
export function pasteBlock(
  table: Table,
  at: CellAt,
  block: string[][],
  languageOf: (columnId: string) => CellLanguage | undefined,
  order: readonly string[] = table.rows.map((r) => r.id),
): void {
  const start = order.indexOf(at.rowId);
  if (start < 0) return;
  const rowAt = (i: number) => table.rows.find((r) => r.id === order[start + i]);
  block.forEach((cells, i) => {
    const row = rowAt(i) ?? addRow(table);
    cells.forEach((text, j) => {
      const column = table.columns[at.col + j];
      if (column)
        setCell(table, row.id, column.id, parseCellInput(text, column), languageOf(column.id));
    });
  });
}

/** Copies the cell at `from` into the same column of the given rows. */
export function fillDown(table: Table, from: CellAt, rowIds: readonly string[]): void {
  const column = table.columns[from.col];
  const source = table.rows.find((r) => r.id === from.rowId);
  if (!column || !source) return;
  const value = source.cells[column.id];
  for (const row of table.rows.filter((r) => rowIds.includes(r.id))) {
    if (value === undefined) continue;
    row.cells[column.id] = typeof value === "object" && value !== null ? { ...value } : value;
  }
}
