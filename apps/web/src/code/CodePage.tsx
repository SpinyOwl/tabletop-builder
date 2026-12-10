import { Link, useParams } from "react-router";
import type { Markup, Project, Stylesheet } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useItemUpdate } from "../state/useItemUpdate";
import { useOpenProject } from "../state/useOpenProject";

export type CodeKind = "markup" | "stylesheet";

const LIST = { markup: "markups", stylesheet: "stylesheets" } as const;

function findSource(project: Project, kind: CodeKind, id: string) {
  const list: readonly (Markup | Stylesheet)[] = project[LIST[kind]];
  return list.find((x) => x.id === id);
}

const textOf = (item: Markup | Stylesheet) => ("html" in item ? item.html : item.css);

function CodeView({ kind, item }: { kind: CodeKind; item: Markup | Stylesheet }) {
  const { t } = useI18n();
  const update = useItemUpdate(LIST[kind], item.id);
  const change = (text: string) =>
    update((x) => {
      if ("html" in x) x.html = text;
      else x.css = text;
    });
  return (
    <div className="code-view">
      <textarea
        className="code-input mono"
        aria-label={t("code.source", { name: item.name })}
        spellCheck={false}
        value={textOf(item)}
        onChange={(e) => change(e.target.value)}
      />
    </div>
  );
}

/** A markup (m/:id) or stylesheet (s/:id) in its own tab, as source code. */
export function CodePage({ kind }: { kind: CodeKind }) {
  const { projectId = "", itemId = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  if (missing) return <div className="page">{t("project.notFound")}</div>;
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  const item = findSource(project, kind, itemId);
  if (!item) {
    return (
      <div className="page">
        <p>{t(kind === "markup" ? "code.markupNotFound" : "code.stylesheetNotFound")}</p>
        <Link to={`/p/${projectId}`}>{t("common.back")}</Link>
      </div>
    );
  }
  return <CodeView key={item.id} kind={kind} item={item} />;
}
