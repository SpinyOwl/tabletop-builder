import { useState } from "react";
import { Link, Outlet, useLocation, useParams } from "react-router";
import type { Project } from "@ttb/core";
import { PanelRight, TriangleAlert } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { useLocaleHotkeys } from "../language/useLocaleHotkeys";
import { useOpenProject } from "../state/useOpenProject";
import { Icon } from "../ui/Icon";
import { CommandPalette } from "./CommandPalette";
import { FilesTree } from "./FilesTree";
import { FolderWatch } from "./FolderWatch";
import { OutlinePane } from "./OutlinePane";
import { ProblemsPanel } from "./ProblemsPanel";
import { useProblems } from "./problemText";
import { ResourceTree } from "./ResourceTree";
import { Sidebar } from "./Sidebar";
import { SlotsContext } from "./slotsContext";
import { TabBar } from "./TabBar";
import { TitleBarContent } from "./TitleBarContent";
import { useExportCommand } from "./useExportCommand";
import { usePalette } from "./usePalette";
import { usePanels, type PanelState } from "./usePanels";
import { useStoredFlag } from "./useStoredFlag";
import { useSourceCommand } from "./useSourceCommand";
import { useWorkbenchCommands } from "./useWorkbenchCommands";
import { ViewBar } from "./ViewBar";

/** The open project's window: title bar content, project sidebar, the active view, status bar. */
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
const FILES_KEY = "layout.explorerFiles";

function WorkbenchLayout({ project }: { project: Project }) {
  const { t } = useI18n();
  const [outline, setOutline] = useState<HTMLElement | null>(null);
  const [properties, setProperties] = useState<HTMLElement | null>(null);
  const [status, setStatus] = useState<HTMLElement | null>(null);
  const [problemsOpen, toggleProblems, flipProblems] = useStoredFlag(PROBLEMS_KEY, false);
  const { explorer, properties: propertiesPanel } = usePanels(useLocation().pathname);
  const [filesView, setFilesView] = useStoredFlag(FILES_KEY, false);
  /** The left bar's Project and Files buttons: show that view, or hide the panel if it shows it. */
  const showExplorer = (files: boolean) => {
    if (explorer.open && filesView === files) return explorer.toggle();
    setFilesView(files);
    if (!explorer.open) explorer.toggle();
  };
  const hasProblems = useProblems(project).length > 0;
  const openExport = useExportCommand(project);
  const palette = usePalette(project);
  useLocaleHotkeys(project);
  useSourceCommand(project);
  useWorkbenchCommands(project, {
    openExport,
    showPalette: palette.show,
    toggleExplorer: explorer.toggle,
    toggleProperties: propertiesPanel.toggle,
    toggleProblems: flipProblems,
  });
  return (
    <SlotsContext value={{ outline, properties, status }}>
      <div className="workbench">
        <TitleBarContent project={project} onSearch={palette.show} onExport={openExport} />
        <div className="wb-body">
          <ViewBar
            explorerOpen={explorer.open && !filesView}
            filesOpen={explorer.open && filesView}
            problemsOpen={problemsOpen}
            hasProblems={hasProblems}
            onExplorer={() => showExplorer(false)}
            onFiles={() => showExplorer(true)}
            onSearch={palette.show}
            onProblems={() => toggleProblems(!problemsOpen)}
          />
          {explorer.open && (
            <Sidebar
              id="explorer"
              side="left"
              label={t("workbench.explorer")}
              drawer={explorer.drawer}
            >
              <div className="wb-tree-pane">
                {filesView ? <FilesTree project={project} /> : <ResourceTree project={project} />}
              </div>
              <OutlinePane slotRef={setOutline} />
            </Sidebar>
          )}
          <section className="wb-centre" aria-label={t("workbench.view")}>
            <TabBar project={project} />
            <PropertiesToggle panel={propertiesPanel} />
            <div className="wb-view" data-tour="view">
              <Outlet />
            </div>
            {problemsOpen && (
              <ProblemsPanel project={project} onClose={() => toggleProblems(false)} />
            )}
          </section>
          <Sidebar
            id="properties"
            side="right"
            label={t("workbench.properties")}
            drawer={propertiesPanel.drawer}
            closed={!propertiesPanel.open}
          >
            <div className="wb-slot" ref={setProperties} data-empty={t("workbench.noProperties")} />
          </Sidebar>
        </div>
        {palette.open && <CommandPalette items={palette.items} onClose={palette.close} />}
        <FolderWatch project={project} />
        <WorkbenchStatus
          project={project}
          onProblems={() => toggleProblems(!problemsOpen)}
          slotRef={setStatus}
        />
      </div>
    </SlotsContext>
  );
}

/** Shows or hides the properties panel; always in the same place, whatever tab is open. */
function PropertiesToggle({ panel }: { panel: PanelState }) {
  const { t } = useI18n();
  const label = `${t("workbench.properties")} (Ctrl+Alt+B)`;
  return (
    <button
      type="button"
      className="icon-btn wb-properties-toggle"
      aria-pressed={panel.open}
      aria-label={t("workbench.properties")}
      title={label}
      onClick={panel.toggle}
    >
      <Icon of={PanelRight} size={16} />
    </button>
  );
}

interface StatusProps {
  project: Project;
  onProblems(): void;
  slotRef(el: HTMLElement | null): void;
}

/** One status bar: the problem count, then whatever the open tab puts in its slot. */
function WorkbenchStatus({ project, onProblems, slotRef }: StatusProps) {
  const { t } = useI18n();
  const count = useProblems(project).length;
  return (
    <footer className="wb-status muted">
      <button
        type="button"
        className={count ? "wb-problems-toggle has-problems" : "wb-problems-toggle"}
        aria-label={t("problems.count", { count })}
        title={t("problems.count", { count })}
        onClick={onProblems}
      >
        <Icon of={TriangleAlert} size={14} />
        {count}
      </button>
      <div className="wb-status-slot" ref={slotRef} />
    </footer>
  );
}
