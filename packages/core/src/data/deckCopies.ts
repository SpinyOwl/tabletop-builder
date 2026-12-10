import type { Deck, Row, Table } from "../model/data";
import type { Project } from "../model/project";
import { addColumn, setCell } from "./tableEdits";

/** A count cell as copies: blank = 1, undefined = not a whole number ≥ 0. */
export function parseCopies(value: Row["cells"][string] | undefined): number | undefined {
  if (value === undefined || value === null || value === "") return 1;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isInteger(n) && n >= 0 ? n : undefined;
}

/** Copies of a row the deck makes: its count cell, 1 when there is none or it is unreadable. */
export function rowCopies(deck: Deck, table: Table, row: Row): number {
  const column = table.columns.find((c) => c.id === deck.countColumn);
  return (column ? parseCopies(row.cells[column.id]) : 1) ?? 1;
}

/**
 * Sets how many copies of a row the deck makes. Without a count column it
 * adds a number column named `columnName` and makes it the deck's count
 * column; other rows stay blank, which counts as one copy. Mutates the
 * project in place, so one store update is one undo step.
 */
export function setRowCopies(
  project: Project,
  deckId: string,
  rowId: string,
  copies: number,
  columnName: string,
): void {
  const deck = project.decks.find((d) => d.id === deckId);
  const table = deck && project.tables.find((t) => t.id === deck.table);
  if (!deck || !table) return;
  let column = table.columns.find((c) => c.id === deck.countColumn);
  if (!column) {
    column = addColumn(table, columnName, "number");
    deck.countColumn = column.id;
  }
  setCell(table, rowId, column.id, Math.max(0, Math.round(copies)));
}
