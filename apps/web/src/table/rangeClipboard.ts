import type { Column, LocaleRequest, Row } from "@ttb/core";
import { ownValue } from "./cellText";
import { editText, rangeCells, type CellRange } from "./gridKeys";

/** The range as tab-separated text, one line per row, as spreadsheets copy it. */
export function rangeText(
  range: CellRange,
  rows: readonly Row[],
  columns: readonly Column[],
  req: LocaleRequest,
): string {
  const lines: string[] = [];
  for (let r = range.top; r <= range.bottom; r++) {
    const row = rows[r];
    const cells = columns.slice(range.left, range.right + 1);
    const text = (c: Column) => editText(ownValue(row?.cells[c.id], req.locale));
    lines.push(cells.map((c) => text(c).replace(/[\t\n]/g, " ")).join("\t"));
  }
  return lines.join("\n");
}

/** Row and column ids of every cell in the range. */
export function rangeIds(range: CellRange, rows: readonly Row[], columns: readonly Column[]) {
  return rangeCells(range).flatMap(([r, c]) => {
    const row = rows[r];
    const column = columns[c];
    return row && column ? [{ rowId: row.id, columnId: column.id }] : [];
  });
}
