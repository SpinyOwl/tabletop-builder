import { Link, useParams } from "react-router";
import { useStore } from "zustand";
import type { Project } from "@ttb/core";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { useOpenProject } from "../state/useOpenProject";
import { useI18n } from "../i18n/useI18n";
import { exportProjectFile } from "../state/files";
import { ComponentsPanel, DecksPanel, ResourcesPanel } from "./panels";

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

function ProjectOverview({ project }: { project: Project }) {
  return (
    <div className="page">
      <ProjectHeader project={project} />
      <DecksPanel project={project} />
      <ComponentsPanel project={project} />
      <ResourcesPanel project={project} />
    </div>
  );
}

function ProjectHeader({ project }: { project: Project }) {
  const platform = usePlatform();
  const store = useProjectStore();
  const update = useStore(store, (s) => s.update);
  const status = useStore(store, (s) => s.status);
  const { t } = useI18n();
  return (
    <section className="page-head">
      <div className="grow">
        <Link to="/" className="crumb">
          ← {t("project.toLibrary")}
        </Link>
        <input
          className="title-input"
          aria-label={t("common.name")}
          value={project.name}
          onChange={(e) => update((d) => void (d.name = e.target.value))}
        />
      </div>
      <div className="toolbar">
        <span className="save-status mono muted" aria-live="polite">
          {t(`save.${status}`)}
        </span>
        <button type="button" className="btn" onClick={() => exportProjectFile(platform, project)}>
          {t("library.export")}
        </button>
      </div>
    </section>
  );
}
