import { useState } from "react";
import type { Column, LocaleRequest, Row } from "@ttb/core";
import { cellView } from "./cellText";

/** Rows whose shown text contains every word of the query, ignoring case. */
export function matchRows(
  rows: readonly Row[],
  columns: readonly Column[],
  req: LocaleRequest,
  query: string,
): readonly Row[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return rows;
  return rows.filter((row) => {
    const text = columns
      .map((c) => cellView(row.cells[c.id], c, req).text)
      .join("\n")
      .toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

/** The table's search field state and the rows it keeps. */
export function useRowSearch(rows: readonly Row[], columns: readonly Column[], req: LocaleRequest) {
  const [query, setQuery] = useState("");
  return { query, setQuery, rows: matchRows(rows, columns, req, query) };
}
