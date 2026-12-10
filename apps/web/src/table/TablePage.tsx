import { useState } from "react";
import { Link, useParams } from "react-router";
import { shownLocale, type Column, type Project, type Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { usePreviewLocale } from "../state/previewLocale";
import { useOpenProject } from "../state/useOpenProject";
import { LocaleSwitch } from "../ui/LocaleSwitch";
import { Slot } from "../workbench/slots";
import { ColumnMenu } from "./ColumnMenu";
import { missingCells } from "./cellText";
import { CsvMenu } from "./CsvMenu";
import { TableGrid } from "./TableGrid";
import { TableToolbar } from "./TableToolbar";
import { TranslationMenu } from "./TranslationMenu";
import { TrashMenu } from "./TrashMenu";
import { useRowSelection } from "./useRowSelection";
import { UntranslatedChip } from "./UntranslatedChip";
import { useTableActions } from "./useTableActions";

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

/** The table's language view: the shown language and the untranslated-rows filter. */
function useLanguageView(project: Project, table: Table) {
  const { chosen, choose } = usePreviewLocale();
  const [onlyMissing, setOnlyMissing] = useState(false);
  const req = { locale: shownLocale(project, chosen), fallback: project.defaultLocale };
  const missing = table.rows.filter((r) => missingCells(r, table.columns, req) > 0);
  const rows = onlyMissing ? missing : table.rows;
  const tools = (
    <>
      <LocaleSwitch locales={project.locales} value={req.locale} onChange={choose} />
      <UntranslatedChip
        count={missing.length}
        active={onlyMissing}
        onToggle={() => setOnlyMissing((v) => !v)}
      />
    </>
  );
  return { req, rows, tools };
}

function TableView({ project, table }: { project: Project; table: Table }) {
  const [menu, setMenu] = useState<{ column: Column; anchor: DOMRect } | null>(null);
  const { req, rows: shown, tools } = useLanguageView(project, table);
  const actions = useTableActions(project, table, req.locale);
  const rows = useRowSelection(table.rows);
  const deleteSelected = () => {
    actions.deleteRows(rows.selected);
    rows.clear();
  };

  return (
    <div className="table-view">
      <TableToolbar
        selectedRows={rows.selected.length}
        onAddRow={actions.addRow}
        onAddColumn={actions.addColumn}
        onDeleteRows={deleteSelected}
        languages={tools}
        end={
          <>
            <TranslationMenu project={project} table={table} target={req.locale} />
            <CsvMenu project={project} table={table} />
            <TrashMenu
              table={table}
              req={req}
              onRestore={actions.restoreRows}
              onEmpty={actions.emptyTrash}
            />
          </>
        }
      />
      <TableGrid
        table={table}
        rows={shown}
        req={req}
        locales={project.locales}
        label={table.name}
        actions={{ ...actions, deleteRows: deleteSelected }}
        selected={rows.selected}
        onPickRow={rows.pick}
        onColumnMenu={(column, anchor) => setMenu({ column, anchor })}
      />
      {menu && (
        <ColumnMenu
          column={menu.column}
          anchor={menu.anchor}
          actions={actions.column(menu.column)}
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
