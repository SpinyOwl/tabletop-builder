import { useCallback, useState } from "react";
import { Link, NavLink, Outlet, useParams } from "react-router";
import { useStore } from "zustand";
import type { Project } from "@ttb/core";
import { StorageIndicator } from "../app/StorageIndicator";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { useOpenProject } from "../state/useOpenProject";
import { HistoryButtons } from "./HistoryButtons";
import { CommandPalette } from "./CommandPalette";
import { ProblemsPanel } from "./ProblemsPanel";
import { useProblems } from "./problemText";
import { ResourceTree } from "./ResourceTree";
import { Sidebar } from "./Sidebar";
import { SlotsContext } from "./slotsContext";
import { TabBar } from "./TabBar";
import { usePalette } from "./usePalette";
import { useStoredFlag } from "./useStoredFlag";
import { ViewBar } from "./ViewBar";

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
  return <WorkbenchLayout project={project} />;
}

const PROBLEMS_KEY = "layout.problems";
const EXPLORER_KEY = "layout.explorer";

function WorkbenchLayout({ project }: { project: Project }) {
  const { t } = useI18n();
  const [outline, setOutline] = useState<HTMLElement | null>(null);
  const [properties, setProperties] = useState<HTMLElement | null>(null);
  const [problemsOpen, toggleProblems] = useStoredFlag(PROBLEMS_KEY, false);
  const [explorerOpen, toggleExplorer] = useStoredFlag(EXPLORER_KEY, true);
  const hasProblems = useProblems(project).length > 0;
  const showProblems = useCallback(() => toggleProblems(true), [toggleProblems]);
  const palette = usePalette(project, showProblems);
  return (
    <SlotsContext value={{ outline, properties }}>
      <div className="workbench">
        <WorkbenchBar project={project} />
        <div className="wb-body">
          <ViewBar
            explorerOpen={explorerOpen}
            problemsOpen={problemsOpen}
            hasProblems={hasProblems}
            onExplorer={() => toggleExplorer(!explorerOpen)}
            onSearch={palette.show}
            onProblems={() => toggleProblems(!problemsOpen)}
          />
          {explorerOpen && (
            <Sidebar id="explorer" side="left" label={t("workbench.explorer")}>
              <div className="wb-section-head">
                <h2 className="label">{t("workbench.explorer")}</h2>
                <NavLink to={`/p/${project.id}`} end className="linklike">
                  {t("workbench.overview")}
                </NavLink>
              </div>
              <ResourceTree project={project} />
              <div className="wb-slot wb-outline" ref={setOutline} />
            </Sidebar>
          )}
          <section className="wb-centre" aria-label={t("workbench.view")}>
            <TabBar project={project} />
            <div className="wb-view">
              <Outlet />
            </div>
            {problemsOpen && (
              <ProblemsPanel project={project} onClose={() => toggleProblems(false)} />
            )}
          </section>
          <Sidebar id="properties" side="right" label={t("workbench.properties")}>
            <div className="wb-slot" ref={setProperties} />
          </Sidebar>
        </div>
        {palette.open && <CommandPalette items={palette.items} onClose={palette.close} />}
        <WorkbenchStatus project={project} onProblems={() => toggleProblems(!problemsOpen)} />
      </div>
    </SlotsContext>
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
      <HistoryButtons />
    </header>
  );
}

function WorkbenchStatus({ project, onProblems }: { project: Project; onProblems(): void }) {
  const { t } = useI18n();
  const status = useStore(useProjectStore(), (s) => s.status);
  const count = useProblems(project).length;
  return (
    <footer className="wb-status mono muted">
      <span aria-live="polite">{t(`save.${status}`)}</span>
      <button
        type="button"
        className={count ? "wb-problems-toggle has-problems" : "wb-problems-toggle"}
        onClick={onProblems}
      >
        {t("problems.count", { count })}
      </button>
      <StorageIndicator />
    </footer>
  );
}
