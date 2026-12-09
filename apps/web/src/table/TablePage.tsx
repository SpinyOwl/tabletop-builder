import { Link, useParams } from "react-router";
import type { Project, Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useOpenProject } from "../state/useOpenProject";
import { Slot } from "../workbench/slots";
import { TableGrid } from "./TableGrid";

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
  const req = { locale: project.defaultLocale, fallback: project.defaultLocale };
  return (
    <div className="table-view">
      <TableGrid table={table} req={req} locales={project.locales} />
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
