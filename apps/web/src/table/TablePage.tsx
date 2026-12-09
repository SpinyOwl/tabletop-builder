import { useState } from "react";
import { Link, useParams } from "react-router";
import {
  addColumn,
  addRow,
  deleteColumn,
  renameColumn,
  setCell,
  setColumnType,
  setTranslatable,
  type Column,
  type Project,
  type Table,
} from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { useOpenProject } from "../state/useOpenProject";
import { Slot } from "../workbench/slots";
import { ColumnMenu, type ColumnActions } from "./ColumnMenu";
import { TableGrid } from "./TableGrid";
import { TableToolbar } from "./TableToolbar";
import { useTableUpdate } from "./useTableUpdate";

/** Name shown in the status bar: the imported file, else the table's own name. */
function sourceName(table: Table): string {
  const { source } = table;
  return source.kind === "csv" || source.kind === "xlsx" ? source.fileName : table.name;
}

function TableStatus({ table }: { table: Table }) {
  const { t } = useI18n();
  return (
    <div className="statusbar">
      <span>{sourceName(table)}</span>
      <span>{t("table.rowCount", { count: table.rows.length })}</span>
      <span>{t("table.columnCount", { count: table.columns.length })}</span>
    </div>
  );
}

function TableView({ project, table }: { project: Project; table: Table }) {
  const { t } = useI18n();
  const platform = usePlatform();
  const store = useProjectStore();
  const edit = useTableUpdate(table.id);
  const [menu, setMenu] = useState<{ column: Column; anchor: DOMRect } | null>(null);
  const req = { locale: project.defaultLocale, fallback: project.defaultLocale };
  const locale = (column: Column) => (column.translatable ? req.locale : undefined);

  const columnActions = (column: Column): ColumnActions => ({
    rename: (name) => edit((tb) => renameColumn(tb, column.id, name)),
    setType: (type) => edit((tb) => setColumnType(tb, column.id, type)),
    setTranslatable: (on) => edit((tb, p) => setTranslatable(tb, column.id, on, p.defaultLocale)),
    remove: () =>
      void platform.dialogs
        .confirm(t("table.confirmDeleteColumn", { name: column.name }))
        .then((ok) => ok && edit((tb) => deleteColumn(tb, column.id))),
  });

  return (
    <div className="table-view">
      <TableToolbar
        onAddRow={() => edit((tb) => void addRow(tb))}
        onAddColumn={() => edit((tb) => void addColumn(tb, t("table.newColumn")))}
      />
      <TableGrid
        table={table}
        req={req}
        locales={project.locales}
        label={table.name}
        onSetCell={(rowId, columnId, value) =>
          edit((tb) => {
            const column = tb.columns.find((c) => c.id === columnId);
            if (column) setCell(tb, rowId, columnId, value, locale(column));
          })
        }
        onUndo={(redo) => (redo ? store.getState().redo() : store.getState().undo())}
        onColumnMenu={(column, anchor) => setMenu({ column, anchor })}
      />
      {menu && (
        <ColumnMenu
          column={menu.column}
          anchor={menu.anchor}
          actions={columnActions(menu.column)}
          onClose={() => setMenu(null)}
        />
      )}
      <Slot name="status">
        <TableStatus table={table} />
      </Slot>
    </div>
  );
}

/** A data table of the project in its own tab. */
export function TablePage() {
  const { projectId = "", tableId = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  if (missing) return <div className="page">{t("project.notFound")}</div>;
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  const table = project.tables.find((x) => x.id === tableId);
  if (!table) {
    return (
      <div className="page">
        <p>{t("table.notFound")}</p>
        <Link to={`/p/${projectId}`}>{t("common.back")}</Link>
      </div>
    );
  }
  return <TableView project={project} table={table} />;
}
