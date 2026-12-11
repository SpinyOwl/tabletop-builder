import { cellValue, type Column, type LocaleRequest, type Row } from "@ttb/core";

/** A cell's value as trimmed text in the requested language; "" when empty. */
export function cellText(row: Row, column: Column, req: LocaleRequest): string {
  const { value } = cellValue(row, column, req);
  return value === null ? "" : String(value).trim();
}

/** Orders rows by one column: numbers by value, text by the language's rules, empty cells last. */
export function compareByColumn(column: Column, req: LocaleRequest) {
  const collator = new Intl.Collator(req.locale, { numeric: true, sensitivity: "base" });
  const byText =
    column.type === "number"
      ? (a: string, b: string) => Number(a) - Number(b)
      : (a: string, b: string) => collator.compare(a, b);
  return (a: Row, b: Row) => {
    const [x, y] = [cellText(a, column, req), cellText(b, column, req)];
    return (x === "" ? 1 : 0) - (y === "" ? 1 : 0) || (x && y ? byText(x, y) : 0);
  };
}
