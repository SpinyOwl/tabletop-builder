import { useState, type PointerEvent } from "react";
import type { Column, ColumnType } from "@ttb/core";

export const NUMBER_COLUMN_WIDTH = 44;
const LIMITS = { min: 56, max: 640 } as const;

const DEFAULT_WIDTHS: Record<ColumnType, number> = {
  text: 200,
  number: 96,
  bool: 80,
  color: 120,
  image: 160,
  rowRef: 160,
  choice: 140,
};

export function clampWidth(width: number): number {
  return Math.round(Math.min(LIMITS.max, Math.max(LIMITS.min, width)));
}

/** Width of a column: the one it was given, else a default for its type. */
export function columnWidth(column: Column, widths: Readonly<Record<string, number>>): number {
  return widths[column.id] ?? DEFAULT_WIDTHS[column.type];
}

/** Width of what an element holds, even when the element clips it. */
function contentWidth(element: Element): number {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect?.().width ?? 0;
}

/** Widest content of the header and the rendered cells of the column at `index` (0 = first data column). */
export function fitWidth(grid: HTMLTableElement, index: number): number {
  const nth = index + 2; // the row-number column comes first
  const cells = grid.querySelectorAll(`th:nth-child(${nth}) .tg-head, td:nth-child(${nth})`);
  const widest = Math.max(0, ...[...cells].map(contentWidth));
  return clampWidth(widest + 24);
}

/** Header edge drag: a live width while dragging, saved once on release. */
export function useColumnResize(save: (columnId: string, width: number) => void) {
  const [live, setLive] = useState<{ id: string; width: number } | null>(null);
  const start = (columnId: string, width: number) => (e: PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const handle = e.currentTarget;
    const from = e.clientX;
    let next = width;
    handle.setPointerCapture?.(e.pointerId);
    handle.onpointermove = (move) => {
      next = clampWidth(width + move.clientX - from);
      setLive({ id: columnId, width: next });
    };
    handle.onpointerup = () => {
      handle.onpointermove = null;
      handle.onpointerup = null;
      setLive(null);
      if (next !== width) save(columnId, next);
    };
  };
  const widthOf = (column: Column, widths: Readonly<Record<string, number>>) =>
    live?.id === column.id ? live.width : columnWidth(column, widths);
  return { start, widthOf };
}
