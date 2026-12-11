import { Link, useParams } from "react-router";
import { useStore } from "zustand";
import type { Project } from "@ttb/core";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { useOpenProject } from "../state/useOpenProject";
import { ProjectProperties } from "../workbench/properties/ProjectProperties";
import { useI18n } from "../i18n/useI18n";
import { exportProjectFile } from "../state/files";
import { TemplatesPanel, DecksPanel } from "./panels";
import { PrintProfilesPanel, TablesPanel } from "./sectionPanels";
import { Download } from "lucide-react";
import { Icon } from "../ui/Icon";
import { TabView } from "../workbench/TabView";

export function ProjectPage() {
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
  return <ProjectOverview project={project} />;
}

/** The project in four sections, as in the tree: templates, data, build, print. */
function ProjectOverview({ project }: { project: Project }) {
  const platform = usePlatform();
  const { t } = useI18n();
  return (
    <TabView
      label={t("project.tools")}
      tour="page-tools"
      scroll
      end={
        <button
          type="button"
          className="btn small"
          onClick={() => exportProjectFile(platform, project)}
        >
          <Icon of={Download} size={14} />
          {t("library.export")}
        </button>
      }
    >
      <div className="page wide overview">
        <ProjectHeader project={project} />
        <TemplatesPanel project={project} />
        <TablesPanel project={project} />
        <DecksPanel project={project} />
        <PrintProfilesPanel project={project} />
      </div>
      <ProjectProperties project={project} />
    </TabView>
  );
}

function ProjectHeader({ project }: { project: Project }) {
  const store = useProjectStore();
  const update = useStore(store, (s) => s.update);
  const { t } = useI18n();
  return (
    <section className="page-head">
      <div className="grow">
        <input
          className="title-input"
          aria-label={t("common.name")}
          value={project.name}
          onChange={(e) => update((d) => void (d.name = e.target.value))}
        />
      </div>
    </section>
  );
}
