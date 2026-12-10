import { Link, useParams } from "react-router";
import type { PrintProfile, Project } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useOpenProject } from "../state/useOpenProject";
import { Slot } from "../workbench/slots";
import { PrintSettings } from "./PrintSettings";

function PrintProfileView({ project, profile }: { project: Project; profile: PrintProfile }) {
  return (
    <div className="print-view">
      <Slot name="properties">
        <PrintSettings project={project} profile={profile} />
      </Slot>
    </div>
  );
}

/** A print profile in its own tab: its settings and the sheets it lays out. */
export function PrintProfilePage() {
  const { projectId = "", profileId = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  if (missing) return <div className="page">{t("project.notFound")}</div>;
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  const profile = project.printProfiles.find((x) => x.id === profileId);
  if (!profile) {
    return (
      <div className="page">
        <p>{t("print.notFound")}</p>
        <Link to={`/p/${projectId}`}>{t("common.back")}</Link>
      </div>
    );
  }
  return <PrintProfileView project={project} profile={profile} />;
}
