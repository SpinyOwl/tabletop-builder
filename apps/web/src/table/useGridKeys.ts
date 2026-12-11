import { useState, type ClipboardEvent, type KeyboardEvent } from "react";
import type { Column, LocaleRequest, Row, Table } from "@ttb/core";
import type { HotkeyId } from "../keymap/catalog";
import { useKeymap } from "../keymap/keymapStore";
import { pressedAction } from "../keymap/useHotkeys";
import { ownValue } from "./cellText";
import type { Editing } from "./GridParts";
import { editText, moveCursor, parseCellInput, type Cursor } from "./gridKeys";
import { parseTsv } from "./paste";
import type { TableActions } from "./useTableActions";

interface Options {
  table: Table;
  /** Rows shown, in order: all rows, or the ones a filter keeps. */
  rows: readonly Row[];
  req: LocaleRequest;
  actions: TableActions;
  /** Rows picked by their numbers; Delete and Ctrl+D act on them. */
  selected: readonly string[];
  /** Brings the cursor row into view and focus back to the grid. */
  reveal(row: number): void;
}

const isTyping = (e: KeyboardEvent) => e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;

const GRID_KEYS: readonly HotkeyId[] = [
  "app.undo",
  "app.redo",
  "table.clear",
  "table.fillDown",
  "table.edit",
];

/** The table action of a key press, from the keymap. */
const gridAction = (e: KeyboardEvent) =>
  pressedAction(e.nativeEvent, GRID_KEYS, useKeymap.getState().overrides);

/** Cursor, in-place editing and spreadsheet keys of the table grid. */
export function useGridKeys({ table, rows: shown, req, actions, selected, reveal }: Options) {
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const rows = shown.length;
  const cols = table.columns.length;
  const at = (c: Cursor) => ({ row: shown[c.row], column: table.columns[c.col] });

  const go = (next: Cursor) => {
    setCursor(next);
    reveal(next.row);
  };

  const write = (c: Cursor, value: Parameters<TableActions["setCell"]>[2]) => {
    const { row, column } = at(c);
    if (row && column) actions.setCell(row.id, column.id, value);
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

  /** Ctrl+D: the selected rows (else the cursor cell) take the value from the row above them. */
  const fillDown = (c: Cursor) => {
    const first = shown.find((r) => selected.includes(r.id));
    if (first) actions.fillDown({ rowId: first.id, col: c.col }, selected);
    else if (c.row > 0)
      actions.fillDown({ rowId: shown[c.row - 1]!.id, col: c.col }, [shown[c.row]!.id]);
  };

  const onCursorKey = (e: KeyboardEvent, c: Cursor, action: HotkeyId | undefined) => {
    const next = e.key === "Enter" ? undefined : moveCursor(c, e.key, e.shiftKey, rows, cols);
    if (next) {
      e.preventDefault();
      go(next);
    } else if (e.key === "Enter" || action === "table.edit") {
      e.preventDefault();
      startEdit(c);
    } else if (action === "table.clear") {
      write(c, null);
    } else if (isTyping(e)) {
      e.preventDefault();
      startEdit(c, e.key);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const action = gridAction(e);
    if (action === "app.undo" || action === "app.redo") return actions.undo(action === "app.redo");
    if (action === "table.clear" && selected.length > 0) return actions.deleteRows(selected);
    if (!cursor) return;
    if (action === "table.fillDown") {
      e.preventDefault();
      return fillDown(cursor);
    }
    onCursorKey(e, cursor, action);
  };

  const onPaste = (e: ClipboardEvent) => {
    const text = e.clipboardData.getData("text/plain");
    const row = cursor && shown[cursor.row];
    if (!cursor || !row || draft !== null || !text) return;
    e.preventDefault();
    actions.paste(
      { rowId: row.id, col: cursor.col },
      parseTsv(text),
      shown.map((r) => r.id),
    );
  };

  const pick = (c: Cursor, edit: boolean) => {
    setCursor(c);
    setDraft(null);
    if (edit) startEdit(c);
  };

  return { cursor, editing, onKeyDown, onPaste, pick };
}
