import { useState, type DragEvent } from "react";
import type { Row, Table } from "@ttb/core";
import type { RowActions } from "./RowMenu";
import type { TableActions } from "./useTableActions";

const ROW_TYPE = "application/x-ttb-row";

interface Drop {
  rowId: string;
  after: boolean;
}

/**
 * Moving rows by dragging their numbers: where the row would land, and the
 * handlers for the number cell (drag source) and the row (drop target).
 */
export function useRowDrag(enabled: boolean, onMove: (rowId: string, drop: Drop) => void) {
  const [drop, setDrop] = useState<Drop | null>(null);
  const source = (rowId: string) =>
    enabled
      ? {
          draggable: true,
          onDragStart: (e: DragEvent) => {
            e.dataTransfer.setData(ROW_TYPE, rowId);
            e.dataTransfer.effectAllowed = "move";
          },
          onDragEnd: () => setDrop(null),
        }
      : {};
  const target = (rowId: string) =>
    enabled
      ? {
          onDragOver: (e: DragEvent<HTMLElement>) => {
            if (!e.dataTransfer.types.includes(ROW_TYPE)) return;
            e.preventDefault();
            const box = e.currentTarget.getBoundingClientRect();
            const after = e.clientY > box.top + box.height / 2;
            if (drop?.rowId !== rowId || drop.after !== after) setDrop({ rowId, after });
          },
          onDrop: (e: DragEvent) => {
            const moved = e.dataTransfer.getData(ROW_TYPE);
            e.preventDefault();
            setDrop(null);
            if (moved && moved !== rowId) onMove(moved, { rowId, after: drop?.after ?? false });
          },
        }
      : {};
  const markOf = (rowId: string) =>
    drop?.rowId === rowId ? (drop.after ? "tg-drop-after" : "tg-drop-before") : undefined;
  return { source, target, markOf };
}

/**
 * Row moves of the grid: dragging numbers (only where the shown order is the
 * table's) and the row-number menu (null when the table is read-only).
 */
export function useRowMoves(table: Table, actions: TableActions, sorted: boolean) {
  const editable = !actions.readOnly;
  const drag = useRowDrag(editable && !sorted, (id, to) => actions.moveRow(id, to.rowId, to.after));
  const rowActions = (row: Row): RowActions | null => {
    if (!editable) return null;
    const at = table.rows.indexOf(row);
    return {
      insert: (below) => actions.insertRow(at + (below ? 1 : 0)),
      remove: () => actions.deleteRows([row.id]),
    };
  };
  return { drag, rowActions };
}
