import { useState, type ClipboardEvent, type KeyboardEvent } from "react";
import type { Column, LocaleRequest, Row, Table } from "@ttb/core";
import type { HotkeyId } from "../keymap/catalog";
import { useKeymap } from "../keymap/keymapStore";
import { pressedAction } from "../keymap/useHotkeys";
import { ownValue } from "./cellText";
import type { Editing } from "./GridParts";
import {
  editText,
  isBlock,
  moveCursor,
  parseCellInput,
  rangeOf,
  type CellRange,
  type Cursor,
} from "./gridKeys";
import { parseTsv } from "./paste";
import { rangeIds, rangeText } from "./rangeClipboard";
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
  "table.insertRowAbove",
  "table.insertRowBelow",
];

/** The table action of a key press, from the keymap. */
const gridAction = (e: KeyboardEvent) =>
  pressedAction(e.nativeEvent, GRID_KEYS, useKeymap.getState().overrides);

/** Cursor, in-place editing and spreadsheet keys of the table grid. */
export function useGridKeys({ table, rows: shown, req, actions, selected, reveal }: Options) {
  const [cursor, setCursor] = useState<Cursor | null>(null);
  /** The other corner of the picked block of cells; the cursor is one corner. */
  const [anchor, setAnchor] = useState<Cursor | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const range: CellRange | null = cursor ? rangeOf(anchor ?? cursor, cursor) : null;
  const rows = shown.length;
  const cols = table.columns.length;
  const at = (c: Cursor) => ({ row: shown[c.row], column: table.columns[c.col] });

  const go = (next: Cursor, extend = false) => {
    if (!extend) setAnchor(next);
    else if (!anchor) setAnchor(cursor);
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
    // A yes/no cell has no editor: Enter, F2, Space or a double-click flips it.
    if (column.type === "bool") {
      if (initial === undefined || initial === " ")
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
      go(next, e.shiftKey && e.key.startsWith("Arrow"));
    } else if (e.key === "Enter" || action === "table.edit") {
      e.preventDefault();
      startEdit(c);
    } else if (action === "table.clear") {
      actions.clearCells(rangeIds(range ?? rangeOf(c, c), shown, table.columns));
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
    if (action === "table.insertRowAbove" || action === "table.insertRowBelow") {
      e.preventDefault();
      const at = table.rows.indexOf(shown[cursor.row]!);
      return actions.insertRow(at + (action === "table.insertRowBelow" ? 1 : 0));
    }
    if (action === "table.fillDown") {
      e.preventDefault();
      return fillDown(cursor);
    }
    onCursorKey(e, cursor, action);
  };

  const onPaste = (e: ClipboardEvent) => {
    const text = e.clipboardData.getData("text/plain");
    const row = range && shown[range.top];
    if (!range || !row || draft !== null || !text) return;
    e.preventDefault();
    actions.paste(
      { rowId: row.id, col: range.left },
      parseTsv(text),
      shown.map((r) => r.id),
    );
  };

  /** Ctrl+C / Ctrl+X: the picked cells as tab-separated text; cutting also empties them. */
  const onCopy = (e: ClipboardEvent, cut = false) => {
    if (!range || draft !== null) return;
    e.preventDefault();
    e.clipboardData.setData("text/plain", rangeText(range, shown, table.columns, req));
    if (cut) actions.clearCells(rangeIds(range, shown, table.columns));
  };

  /** A click picks a cell; with Shift, or while dragging, it stretches the block to it. */
  const pick = (c: Cursor, edit: boolean, extend = false) => {
    if (extend) setAnchor((a) => a ?? cursor ?? c);
    else setAnchor(c);
    setCursor(c);
    setDraft(null);
    if (edit) startEdit(c);
  };

  const block = range && isBlock(range) ? range : null;
  return { cursor, range: block, editing, onKeyDown, onPaste, onCopy, pick };
}
