import { Link, NavLink, Outlet, useParams } from "react-router";
import { useStore } from "zustand";
import type { Project } from "@ttb/core";
import { StorageIndicator } from "../app/StorageIndicator";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { useOpenProject } from "../state/useOpenProject";
import { Sidebar } from "./Sidebar";

/** The open project's window: top bar, project sidebar, the active view, status bar. */
export function Workbench() {
  const { projectId = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  if (missing) {
    return (
      <div className="page">
        <p>{t("project.notFound")}</p>
        <Link to="/">{t("project.toLibrary")}</Link>
      </div>
    );
  }
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  return (
    <div className="workbench">
      <WorkbenchBar project={project} />
      <div className="wb-body">
        <Sidebar id="explorer" side="left" label={t("workbench.explorer")}>
          <ProjectNav project={project} />
        </Sidebar>
        <section className="wb-centre" aria-label={t("workbench.view")}>
          <Outlet />
        </section>
      </div>
      <WorkbenchStatus />
    </div>
  );
}

function WorkbenchBar({ project }: { project: Project }) {
  const { t } = useI18n();
  return (
    <header className="wb-bar">
      <nav className="wb-crumbs" aria-label={t("workbench.path")}>
        <Link to="/">{t("workbench.projects")}</Link>
        <span aria-hidden>/</span>
        <strong>{project.name}</strong>
      </nav>
    </header>
  );
}

/** Project views; the resource tree replaces this list. */
function ProjectNav({ project }: { project: Project }) {
  const { t } = useI18n();
  const base = `/p/${project.id}`;
  return (
    <nav className="wb-nav">
      <h2 className="label pad">{t("workbench.explorer")}</h2>
      <NavLink to={base} end>
        {t("workbench.overview")}
      </NavLink>
      {project.components.map((c) => (
        <NavLink key={c.id} to={`${base}/c/${c.id}`}>
          {c.name}
        </NavLink>
      ))}
      <NavLink to={`${base}/resources`}>{t("project.resources")}</NavLink>
    </nav>
  );
}

function WorkbenchStatus() {
  const { t } = useI18n();
  const status = useStore(useProjectStore(), (s) => s.status);
  return (
    <footer className="wb-status mono muted">
      <span aria-live="polite">{t(`save.${status}`)}</span>
      <StorageIndicator />
    </footer>
  );
}
