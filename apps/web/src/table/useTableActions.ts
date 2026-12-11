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
  textsLostWhenPlain,
  type CellLanguage,
  type Column,
  type Project,
  type Scalar,
  type Table,
} from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import type { ColumnActions } from "./ColumnMenu";
import type { NewColumn } from "./NewColumnPopover";
import { fillDown, pasteBlock, type CellAt } from "./paste";
import { useTableUpdate } from "./useTableUpdate";

export interface TableActions {
  setCell(rowId: string, columnId: string, value: Scalar): void;
  /** Empties the given cells in one step (one undo). */
  clearCells(cells: readonly { rowId: string; columnId: string }[]): void;
  addRow(): void;
  /** Adds a column at `at`, at the end by default. */
  addColumn(column: NewColumn, at?: number): void;
  column(column: Column): ColumnActions;
  deleteRows(rowIds: readonly string[]): void;
  restoreRows(rowIds: readonly string[]): void;
  emptyTrash(): void;
  /** Pastes down the rows in `order` (as shown), adding rows past the end. */
  paste(at: CellAt, block: string[][], order: readonly string[]): void;
  fillDown(from: CellAt, rowIds: readonly string[]): void;
  undo(redo: boolean): void;
}

/** Every edit the table tab offers, written in `locale` for translatable columns. */
export function useTableActions(project: Project, table: Table, locale: string): TableActions {
  const { t } = useI18n();
  const platform = usePlatform();
  const store = useProjectStore();
  const edit = useTableUpdate(table.id);
  const languageOf =
    (tb: Table) =>
    (columnId: string): CellLanguage | undefined =>
      tb.columns.find((c) => c.id === columnId)?.translatable
        ? { locale, plainLocale: project.defaultLocale }
        : undefined;

  return {
    setCell: (rowId, columnId, value) =>
      edit((tb) => setCell(tb, rowId, columnId, value, languageOf(tb)(columnId))),
    clearCells: (cells) =>
      edit((tb) =>
        cells.forEach(({ rowId, columnId }) =>
          setCell(tb, rowId, columnId, null, languageOf(tb)(columnId)),
        ),
      ),
    addRow: () => edit((tb) => void addRow(tb)),
    addColumn: ({ name, type, translatable }, at) =>
      edit((tb) => void (addColumn(tb, name, type, at).translatable = translatable)),
    column: (column) => ({
      rename: (name) => edit((tb) => renameColumn(tb, column.id, name)),
      setType: (type) => edit((tb) => setColumnType(tb, column.id, type)),
      setTranslatable: (on) => {
        const lost = on ? 0 : textsLostWhenPlain(table, column.id, project.defaultLocale);
        const ask = t("table.confirmPlain", { name: column.name, count: lost });
        void (lost === 0 ? Promise.resolve(true) : platform.dialogs.confirm(ask)).then(
          (ok) => ok && edit((tb) => setTranslatable(tb, column.id, on, project.defaultLocale)),
        );
      },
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
    paste: (at, block, order) => edit((tb) => pasteBlock(tb, at, block, languageOf(tb), order)),
    fillDown: (from, ids) => edit((tb) => fillDown(tb, from, ids)),
    undo: (redo) => (redo ? store.getState().redo() : store.getState().undo()),
  };
}

const ignore = () => undefined;

/** The same actions for a table that follows a Google Sheet: only undo works. */
export function readOnly(actions: TableActions): TableActions {
  return {
    ...actions,
    setCell: ignore,
    clearCells: ignore,
    addRow: ignore,
    addColumn: ignore,
    deleteRows: ignore,
    paste: ignore,
    fillDown: ignore,
  };
}
