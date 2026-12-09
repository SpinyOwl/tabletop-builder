import {
  isBlank,
  resolveLocalized,
  type Column,
  type Localized,
  type Scalar,
  type LocaleRequest,
} from "@ttb/core";

export interface CellView {
  text: string;
  /** A translatable cell with no text of its own in the requested language. */
  missing: boolean;
}

/** A cell's own value in one language, without falling back. */
export function ownValue(cell: Localized | undefined, locale: string): Scalar | undefined {
  return cell !== null && typeof cell === "object" ? cell[locale] : cell;
}

/** What a cell shows in the grid, in the requested language (or the fallback one). */
export function cellView(
  cell: Localized | undefined,
  column: Column,
  req: LocaleRequest,
): CellView {
  const missing = column.translatable && isBlank(ownValue(cell, req.locale));
  const { value } = resolveLocalized(cell, req);
  if (value === null || value === "" || value === false) return { text: "", missing };
  return { text: value === true ? "✓" : String(value), missing };
}
