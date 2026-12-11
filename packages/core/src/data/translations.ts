import type { Localized } from "../model/common";
import type { Table } from "../model/data";
import { formatCsv, parseCsv } from "../file/csv";
import { ROW_ID_HEADER } from "../file/tableCsv";
import { isBlank } from "../locale/localize";
import { setCell } from "./tableEdits";

const header = (name: string, locale: string) => `${name}@${locale}`;

/** A cell's own text in `locale`, no fallback; a plain value counts as the `source` language. */
function textIn(cell: Localized | undefined, locale: string, source: string): string {
  const value =
    cell !== null && typeof cell === "object" ? cell[locale] : locale === source ? cell : null;
  return value === null || value === undefined ? "" : String(value);
}

/**
 * A CSV for a translator: row ids, then for each translatable column the
 * source text and the text in `target` (to fill in).
 */
export function translationCsv(table: Table, source: string, target: string): string {
  const columns = table.columns.filter((c) => c.translatable);
  const head = [
    ROW_ID_HEADER,
    ...columns.flatMap((c) => [header(c.name, source), header(c.name, target)]),
  ];
  const records = table.rows.map((row) => [
    row.id,
    ...columns.flatMap((c) => [
      textIn(row.cells[c.id], source, source),
      textIn(row.cells[c.id], target, source),
    ]),
  ]);
  return formatCsv([head, ...records]);
}

export interface TranslationImport {
  /** Cells written. */
  written: number;
  /** Records whose row id is not in the table. */
  unknownRows: number;
}

/**
 * Reads a translator's CSV back: only the `target` columns are written, to
 * rows matched by id; empty fields leave the cell as it was.
 */
export function applyTranslationCsv(
  table: Table,
  text: string,
  target: string,
  source: string,
): TranslationImport {
  const [head = [], ...records] = parseCsv(text);
  const idIndex = head.indexOf(ROW_ID_HEADER);
  const targets = table.columns
    .filter((c) => c.translatable)
    .map((c) => ({ column: c, index: head.indexOf(header(c.name, target)) }))
    .filter((t) => t.index >= 0);
  const result: TranslationImport = { written: 0, unknownRows: 0 };
  for (const record of records) {
    const row = table.rows.find((r) => r.id === record[idIndex]);
    if (!row) {
      result.unknownRows++;
      continue;
    }
    for (const { column, index } of targets) {
      const value = record[index];
      if (isBlank(value)) continue;
      setCell(table, row.id, column.id, value!, { locale: target, plainLocale: source });
      result.written++;
    }
  }
  return result;
}
