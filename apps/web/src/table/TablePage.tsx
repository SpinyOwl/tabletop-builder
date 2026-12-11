import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import type { Column, Project, Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useOpenProject } from "../state/useOpenProject";
import { Slot } from "../workbench/slots";
import { ColumnMenu } from "./ColumnMenu";
import { LanguageHint } from "./LanguageHint";
import { NewColumnPopover } from "./NewColumnPopover";
import { DataMenu } from "./DataMenu";
import { TableGrid } from "./TableGrid";
import { TableToolbar } from "./TableToolbar";
import { TrashMenu } from "./TrashMenu";
import { useRowSelection } from "./useRowSelection";
import { SheetDialog } from "./SheetDialog";
import { TableStatus } from "./TableStatus";
import { useLanguageView } from "./useLanguageView";
import { readOnly, useTableActions } from "./useTableActions";
import { useSheetSource } from "./useSheetSource";
import { TableProperties } from "./TableProperties";
import { TableStructure } from "./TableStructure";
import { UsedIn } from "./UsedIn";
import { useRowSearch } from "./useRowSearch";
import { useTableView, viewRows } from "./tableView";
import { TableAssetsProvider } from "./TableAssetsProvider";

function TableView({ project, table }: { project: Project; table: Table }) {
  const [menu, setMenu] = useState<{ column: Column; anchor: DOMRect } | null>(null);
  const [adding, setAdding] = useState<{ anchor: DOMRect; at?: number } | null>(null);
  const [linking, setLinking] = useState(false);
  const { req, rows: languageRows, tools, same } = useLanguageView(project, table);
  const search = useRowSearch(languageRows, table.columns, req);
  const tab = useTableView(table.id);
  const shown = viewRows(search.rows, table.columns, req, tab.view);
  const sheet = useSheetSource(project, table);
  const editable = useTableActions(project, table, req.locale);
  const actions = sheet.linked ? readOnly(editable) : editable;
  const rows = useRowSelection(shown);
  // {{t:key}} reads the key column and the first translatable column: keep that shape.
  const [params] = useSearchParams();
  const deleteSelected = () => {
    actions.deleteRows(rows.selected);
    rows.clear();
  };

  return (
    <div className="table-view">
      <TableToolbar
        editable={!sheet.linked}
        selectedRows={rows.selected.length}
        onAddRow={actions.addRow}
        onAddColumn={(anchor) => setAdding({ anchor })}
        onDeleteRows={deleteSelected}
        query={search.query}
        onQuery={search.setQuery}
        languages={tools}
        end={
          <>
            <UsedIn project={project} table={table} />
            <DataMenu
              project={project}
              table={table}
              target={req.locale}
              sheet={sheet.linked ? sheet : null}
              onLinkSheet={() => setLinking(true)}
            />
            <TrashMenu
              table={table}
              req={req}
              onRestore={actions.restoreRows}
              onEmpty={actions.emptyTrash}
            />
          </>
        }
      />
      {!sheet.linked && (
        <LanguageHint
          columns={same}
          code={req.locale}
          fallback={req.fallback}
          onTranslate={(columns) => columns.forEach((c) => actions.column(c).setTranslatable(true))}
        />
      )}
      <TableGrid
        table={table}
        rows={shown}
        req={req}
        locales={project.locales}
        same={new Set(same.map((c) => c.id))}
        label={table.name}
        actions={{ ...actions, deleteRows: deleteSelected }}
        selected={rows.selected}
        onPickRow={rows.pick}
        view={tab.view}
        onWidth={tab.setWidth}
        onColumnMenu={(column, anchor) => setMenu({ column, anchor })}
        focusRow={params.get("row")}
      />
      {menu && (
        <ColumnMenu
          column={menu.column}
          view={{
            descending: tab.view.sort?.column === menu.column.id ? tab.view.sort.descending : null,
            filter: tab.view.filters[menu.column.id] ?? "",
            sort: (descending) =>
              tab.sortBy(descending === null ? null : { column: menu.column.id, descending }),
            setFilter: (text) => tab.filter(menu.column.id, text),
            ...(table.columns[0]?.id === menu.column.id && {
              frozen: tab.view.frozen,
              setFrozen: tab.setFrozen,
            }),
          }}
          anchor={menu.anchor}
          actions={actions.column(menu.column)}
          viewOnly={Boolean(sheet.linked)}
          onInsert={(side) => {
            const index = table.columns.findIndex((c) => c.id === menu.column.id);
            setAdding({ anchor: menu.anchor, at: side === "left" ? index : index + 1 });
          }}
          onClose={() => setMenu(null)}
        />
      )}
      {adding && (
        <NewColumnPopover
          anchor={adding.anchor}
          multilingual={project.locales.length > 1}
          onAdd={(column) => actions.addColumn(column, adding.at)}
          onClose={() => setAdding(null)}
        />
      )}
      {linking && (
        <SheetDialog
          busy={sheet.busy}
          problem={sheet.problem}
          onLink={(url) => void sheet.link(url).then((ok) => ok && setLinking(false))}
          onClose={() => setLinking(false)}
        />
      )}
      <TableStructure table={table} />
      <TableProperties project={project} table={table} />
      <Slot name="status">
        <TableStatus table={table} shown={shown.length} view={tab.view} onResetView={tab.reset} />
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
  return (
    <TableAssetsProvider project={project} table={table}>
      <TableView project={project} table={table} />
    </TableAssetsProvider>
  );
}
