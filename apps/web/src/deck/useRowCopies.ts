import { useCallback } from "react";
import { useStore } from "zustand";
import { rowCopies, setRowCopies, type Deck, type Row, type Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";

export interface RowCopies {
  /** Copies the deck makes of the row. */
  of(row: Row): number;
  /** Sets them; adds a «Копии» column first when the deck has no count column. */
  set(row: Row, copies: number): void;
  /** False for a table that follows a Google Sheet. */
  editable: boolean;
}

/** Reads and writes how many copies of each row a deck makes; one undo per change. */
export function useRowCopies(deck: Deck, table: Table | undefined): RowCopies {
  const { t } = useI18n();
  const update = useStore(useProjectStore(), (s) => s.update);
  const columnName = t("deck.copiesColumn");
  const set = useCallback(
    (row: Row, copies: number) =>
      update((draft) => setRowCopies(draft, deck.id, row.id, copies, columnName)),
    [update, deck.id, columnName],
  );
  return {
    of: (row) => (table ? rowCopies(deck, table, row) : 1),
    set,
    editable: !!table && table.source.kind !== "gsheet",
  };
}
