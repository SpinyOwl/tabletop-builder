import type { ColumnType, Table } from "../model/data";
import type { Localized, Scalar } from "../model/common";
import { isBlank } from "../locale/localize";
import { mapColumnCells } from "./tableEdits";

const TRUE_WORDS = new Set(["true", "yes", "1", "да", "x", "+"]);

/** A scalar as it reads in a column of `type`; values that don't fit become null. */
export function convertScalar(value: Scalar, type: ColumnType): Scalar {
  if (isBlank(value)) return value;
  switch (type) {
    case "number": {
      const n = typeof value === "number" ? value : Number(String(value).trim().replace(",", "."));
      return Number.isFinite(n) ? n : null;
    }
    case "bool":
      return typeof value === "boolean"
        ? value
        : TRUE_WORDS.has(String(value).trim().toLowerCase());
    default:
      return typeof value === "string" ? value : String(value);
  }
}

function convertCell(cell: Localized | undefined, type: ColumnType): Localized | undefined {
  if (cell === undefined || cell === null || typeof cell !== "object") {
    return cell === undefined ? cell : convertScalar(cell, type);
  }
  return Object.fromEntries(Object.entries(cell).map(([l, v]) => [l, convertScalar(v, type)]));
}

/** Changes a column's type and converts its values. */
export function setColumnType(table: Table, columnId: string, type: ColumnType): void {
  const column = table.columns.find((c) => c.id === columnId);
  if (!column || column.type === type) return;
  column.type = type;
  mapColumnCells(table, columnId, (cell) => convertCell(cell, type));
}

/** The one value kept when a per-language cell becomes plain: default language, else the first filled one. */
function plainValue(values: Record<string, Scalar>, defaultLocale: string): Scalar {
  const own = values[defaultLocale];
  if (!isBlank(own)) return own;
  return Object.values(values).find((v) => !isBlank(v)) ?? null;
}

/**
 * Turns per-language values on or off. On: a plain value becomes the text of
 * `defaultLocale`. Off: the default-language text (or the first filled one) stays.
 */
export function setTranslatable(
  table: Table,
  columnId: string,
  translatable: boolean,
  defaultLocale: string,
): void {
  const column = table.columns.find((c) => c.id === columnId);
  if (!column || column.translatable === translatable) return;
  column.translatable = translatable;
  mapColumnCells(table, columnId, (cell) => {
    if (cell === undefined) return cell;
    const isObject = cell !== null && typeof cell === "object";
    if (translatable) return isObject ? cell : { [defaultLocale]: cell };
    return isObject ? plainValue(cell, defaultLocale) : cell;
  });
}

/** Texts in other languages that turning the column's translation off would drop. */
export function textsLostWhenPlain(table: Table, columnId: string, defaultLocale: string): number {
  let lost = 0;
  for (const row of [...table.rows, ...table.trash]) {
    const cell = row.cells[columnId];
    if (cell === null || typeof cell !== "object") continue;
    const kept = plainValue(cell, defaultLocale);
    lost += Object.values(cell).filter((v) => !isBlank(v) && v !== kept).length;
  }
  return lost;
}
