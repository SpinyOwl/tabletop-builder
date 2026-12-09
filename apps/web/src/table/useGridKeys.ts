import { useState, type KeyboardEvent } from "react";
import type { Column, LocaleRequest, Table } from "@ttb/core";
import { ownValue } from "./cellText";
import type { Editing, SetCell } from "./GridParts";
import { editText, moveCursor, parseCellInput, type Cursor } from "./gridKeys";

interface Options {
  table: Table;
  req: LocaleRequest;
  onSetCell: SetCell;
  onUndo(redo: boolean): void;
  /** Brings the cursor row into view and focus back to the grid. */
  reveal(row: number): void;
}

const isTyping = (e: KeyboardEvent) => e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;

/** Cursor, in-place editing and spreadsheet keys of the table grid. */
export function useGridKeys({ table, req, onSetCell, onUndo, reveal }: Options) {
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const rows = table.rows.length;
  const cols = table.columns.length;
  const at = (c: Cursor) => ({ row: table.rows[c.row], column: table.columns[c.col] });

  const go = (next: Cursor) => {
    setCursor(next);
    reveal(next.row);
  };

  const write = (c: Cursor, value: Parameters<SetCell>[2]) => {
    const { row, column } = at(c);
    if (row && column) onSetCell(row.id, column.id, value);
  };

  const startEdit = (c: Cursor, initial?: string) => {
    const { row, column } = at(c);
    if (!row || !column) return;
    if (column.type === "bool" && initial === undefined) {
      write(c, !ownValue(row.cells[column.id], req.locale));
      return;
    }
    setDraft(initial ?? editText(ownValue(row.cells[column.id], req.locale)));
  };

  const editing: Editing | null =
    cursor && draft !== null
      ? {
          initial: draft,
          commit: (text, move, shift) => {
            write(cursor, parseCellInput(text, at(cursor).column as Column));
            setDraft(null);
            const next = move === "blur" ? undefined : moveCursor(cursor, move, shift, rows, cols);
            if (next) go(next);
            else reveal(cursor.row);
          },
          cancel: () => {
            setDraft(null);
            reveal(cursor.row);
          },
        }
      : null;

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey)) return onUndo(e.shiftKey);
    if (e.key.toLowerCase() === "y" && (e.ctrlKey || e.metaKey)) return onUndo(true);
    if (!cursor) return;
    const next = e.key === "Enter" ? undefined : moveCursor(cursor, e.key, e.shiftKey, rows, cols);
    if (next) {
      e.preventDefault();
      go(next);
    } else if (e.key === "Enter" || e.key === "F2") {
      e.preventDefault();
      startEdit(cursor);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      write(cursor, null);
    } else if (isTyping(e)) {
      e.preventDefault();
      startEdit(cursor, e.key);
    }
  };

  const pick = (c: Cursor, edit: boolean) => {
    setCursor(c);
    setDraft(null);
    if (edit) startEdit(c);
  };

  return { cursor, editing, onKeyDown, pick };
}
