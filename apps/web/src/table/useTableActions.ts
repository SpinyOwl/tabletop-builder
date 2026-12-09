import {
  addColumn,
  addRow,
  deleteColumn,
  deleteRows,
  emptyTrash,
  renameColumn,
  restoreRows,
  setCell,
  setColumnType,
  setTranslatable,
  type Column,
  type Project,
  type Scalar,
  type Table,
} from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import type { ColumnActions } from "./ColumnMenu";
import type { Cursor } from "./gridKeys";
import { fillDown, pasteBlock } from "./paste";
import { useTableUpdate } from "./useTableUpdate";

export interface TableActions {
  setCell(rowId: string, columnId: string, value: Scalar): void;
  addRow(): void;
  addColumn(): void;
  column(column: Column): ColumnActions;
  deleteRows(rowIds: readonly string[]): void;
  restoreRows(rowIds: readonly string[]): void;
  emptyTrash(): void;
  paste(at: Cursor, block: string[][]): void;
  fillDown(from: Cursor, rowIds: readonly string[]): void;
  undo(redo: boolean): void;
}

/** Every edit the table tab offers, written in `locale` for translatable columns. */
export function useTableActions(project: Project, table: Table, locale: string): TableActions {
  const { t } = useI18n();
  const platform = usePlatform();
  const store = useProjectStore();
  const edit = useTableUpdate(table.id);
  const localeOf = (tb: Table) => (columnId: string) =>
    tb.columns.find((c) => c.id === columnId)?.translatable ? locale : undefined;

  return {
    setCell: (rowId, columnId, value) =>
      edit((tb) => setCell(tb, rowId, columnId, value, localeOf(tb)(columnId))),
    addRow: () => edit((tb) => void addRow(tb)),
    addColumn: () => edit((tb) => void addColumn(tb, t("table.newColumn"))),
    column: (column) => ({
      rename: (name) => edit((tb) => renameColumn(tb, column.id, name)),
      setType: (type) => edit((tb) => setColumnType(tb, column.id, type)),
      setTranslatable: (on) =>
        edit((tb) => setTranslatable(tb, column.id, on, project.defaultLocale)),
      remove: () =>
        void platform.dialogs
          .confirm(t("table.confirmDeleteColumn", { name: column.name }))
          .then((ok) => ok && edit((tb) => deleteColumn(tb, column.id))),
    }),
    deleteRows: (ids) => edit((tb) => deleteRows(tb, ids)),
    restoreRows: (ids) => edit((tb) => restoreRows(tb, ids)),
    emptyTrash: () =>
      void platform.dialogs
        .confirm(t("table.confirmEmptyTrash", { count: table.trash.length }))
        .then((ok) => ok && edit((tb) => emptyTrash(tb))),
    paste: (at, block) => edit((tb) => pasteBlock(tb, at, block, localeOf(tb))),
    fillDown: (from, ids) => edit((tb) => fillDown(tb, from, ids)),
    undo: (redo) => (redo ? store.getState().redo() : store.getState().undo()),
  };
}
