import { Link, useParams } from "react-router";
import { useI18n } from "../i18n/useI18n";
import { useOpenProject } from "../state/useOpenProject";
import { IconsSection } from "./IconsSection";
import { KeywordsSection } from "./KeywordsSection";
import { VariablesSection } from "./VariablesSection";

/** Project resources shared by every component: variables, icons, keywords. */
export function ResourcesPage() {
  const { projectId = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  if (missing) return <div className="page">{t("project.notFound")}</div>;
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  return (
    <div className="page">
      <section className="page-head">
        <div>
          <Link to={`/p/${project.id}`} className="crumb">
            ← {project.name}
          </Link>
          <h1>{t("project.resources")}</h1>
        </div>
      </section>
      <VariablesSection project={project} />
      <IconsSection project={project} />
      <KeywordsSection project={project} />
    </div>
  );
}
