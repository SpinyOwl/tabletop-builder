import type { ComponentType } from "react";
import { Navigate, useParams } from "react-router";
import type { Project } from "@ttb/core";
import { ProjectProperties } from "../workbench/properties/ProjectProperties";
import { useI18n } from "../i18n/useI18n";
import { useOpenProject } from "../state/useOpenProject";
import { IconsSection } from "./IconsSection";
import { KeywordsSection } from "./KeywordsSection";
import { VariablesSection } from "./VariablesSection";
import { RESOURCE_TABS, type ResourceTab } from "./resourceTabs";

const SECTIONS: Record<ResourceTab, ComponentType<{ project: Project }>> = {
  variables: VariablesSection,
  icons: IconsSection,
  keywords: KeywordsSection,
};

function isResourceTab(name: string): name is ResourceTab {
  return (RESOURCE_TABS as readonly string[]).includes(name);
}

/** One kind of project-wide resource (variables, icons or keywords) in its own tab. */
export function ResourcesPage() {
  const { projectId = "", section = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  if (!isResourceTab(section))
    return <Navigate to={`/p/${projectId}/resources/variables`} replace />;
  if (missing) return <div className="page">{t("project.notFound")}</div>;
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  const Section = SECTIONS[section];
  return (
    <div className="page">
      <Section project={project} />
      <ProjectProperties project={project} />
    </div>
  );
}
