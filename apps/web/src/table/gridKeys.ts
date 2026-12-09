import { convertScalar, type Column, type Scalar } from "@ttb/core";

export interface Cursor {
  row: number;
  col: number;
}

const STEPS: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  Enter: [1, 0],
  Tab: [0, 1],
};

const clamp = (v: number, max: number) => Math.max(0, Math.min(v, max - 1));

/**
 * Where a navigation key moves the cursor in a grid of `rows` × `cols`;
 * Shift reverses Enter and Tab. Undefined for keys that don't move it.
 */
export function moveCursor(
  cursor: Cursor,
  key: string,
  shift: boolean,
  rows: number,
  cols: number,
): Cursor | undefined {
  const step = STEPS[key];
  if (!step) return undefined;
  const sign = shift && (key === "Enter" || key === "Tab") ? -1 : 1;
  return {
    row: clamp(cursor.row + step[0] * sign, rows),
    col: clamp(cursor.col + step[1] * sign, cols),
  };
}

/** A typed cell value from the editor's text: blank clears, numbers stay as typed if unreadable. */
export function parseCellInput(text: string, column: Column): Scalar {
  if (text.trim() === "") return null;
  if (column.type === "number") return convertScalar(text, "number") ?? text;
  return convertScalar(text, column.type);
}

/** Text shown in the cell editor when it opens. */
export function editText(value: Scalar | undefined): string {
  return value === null || value === undefined ? "" : String(value);
}
