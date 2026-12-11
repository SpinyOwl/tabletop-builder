import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import type { Column, Project, Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useOpenProject } from "../state/useOpenProject";
import { Slot } from "../workbench/slots";
import { ColumnMenu } from "./ColumnMenu";
import { LanguageHint } from "./LanguageHint";
import { CsvMenu } from "./CsvMenu";
import { TableGrid } from "./TableGrid";
import { TableToolbar } from "./TableToolbar";
import { TranslationMenu } from "./TranslationMenu";
import { TrashMenu } from "./TrashMenu";
import { useRowSelection } from "./useRowSelection";
import { SheetDialog } from "./SheetDialog";
import { TableStatus } from "./TableStatus";
import { useLanguageView } from "./useLanguageView";
import { readOnly, useTableActions } from "./useTableActions";
import { useSheetSource } from "./useSheetSource";

function TableView({ project, table }: { project: Project; table: Table }) {
  const [menu, setMenu] = useState<{ column: Column; anchor: DOMRect } | null>(null);
  const [linking, setLinking] = useState(false);
  const { req, rows: shown, tools, same } = useLanguageView(project, table);
  const sheet = useSheetSource(project, table);
  const editable = useTableActions(project, table, req.locale);
  const { t } = useI18n();
  const actions = sheet.linked ? readOnly(editable) : editable;
  const rows = useRowSelection(table.rows);
  // {{t:key}} reads the key column and the first translatable column: keep that shape.
  const fixedColumns = table.id === project.translationTable;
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
        onAddColumn={fixedColumns ? undefined : actions.addColumn}
        onDeleteRows={deleteSelected}
        languages={tools}
        end={
          <>
            <TranslationMenu project={project} table={table} target={req.locale} />
            {sheet.linked ? (
              <button
                type="button"
                className="btn small"
                disabled={sheet.busy}
                onClick={() => void sheet.refresh()}
              >
                {t("sheet.refresh")}
              </button>
            ) : (
              <CsvMenu project={project} table={table} onLinkSheet={() => setLinking(true)} />
            )}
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
        onColumnMenu={(column, anchor) => !sheet.linked && setMenu({ column, anchor })}
        focusRow={params.get("row")}
      />
      {menu && (
        <ColumnMenu
          column={menu.column}
          anchor={menu.anchor}
          actions={actions.column(menu.column)}
          fixed={fixedColumns}
          onClose={() => setMenu(null)}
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
