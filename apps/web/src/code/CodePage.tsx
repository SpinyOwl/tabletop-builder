import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { fieldCatalog, type Markup, type Project, type Stylesheet } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useItemUpdate } from "../state/useItemUpdate";
import { useOpenProject } from "../state/useOpenProject";
import type { HtmlBlockIssue } from "@ttb/render-html";
import { CodeEditor } from "./CodeEditor";
import { CodeProperties } from "./CodeProperties";
import { CodeStructure } from "./CodeStructure";
import { CodeToolbar } from "./CodeToolbar";
import { TabView } from "../workbench/TabView";
import { useStoredFlag } from "../workbench/useStoredFlag";
import { openingTag, type SourceRange } from "./codeMarkers";
import { MarkupPreview } from "./MarkupPreview";
import { useCodeMarkers } from "./useCodeMarkers";

export type CodeKind = "markup" | "stylesheet";

const LIST = { markup: "markups", stylesheet: "stylesheets" } as const;
const LANGUAGE = { markup: "html", stylesheet: "css" } as const;

function findSource(project: Project, kind: CodeKind, id: string) {
  const list: readonly (Markup | Stylesheet)[] = project[LIST[kind]];
  return list.find((x) => x.id === id);
}

const textOf = (item: Markup | Stylesheet) => ("html" in item ? item.html : item.css);

export interface CodeViewProps {
  kind: CodeKind;
  item: Markup | Stylesheet;
  project: Project;
}

function CodeView({ kind, item, project }: CodeViewProps) {
  const { t } = useI18n();
  const catalog = useMemo(() => fieldCatalog(project), [project]);
  const update = useItemUpdate(LIST[kind], item.id);
  const [reveal, setReveal] = useState<SourceRange>();
  const [issues, setIssues] = useState<readonly HtmlBlockIssue[]>([]);
  const markers = useCodeMarkers("html" in item ? item.html : "", issues, catalog);
  const [wrap, setWrap] = useStoredFlag("view.code.wrap", true);
  const [preview, setPreview] = useStoredFlag("view.code.preview", true);
  const change = (text: string) =>
    update((x) => {
      if ("html" in x) x.html = text;
      else x.css = text;
    });
  return (
    <TabView
      label={t("code.tools")}
      tour="code-tools"
      tools={
        <CodeToolbar flags={{ wrap, setWrap, preview, setPreview }} markup={kind === "markup"} />
      }
    >
      <div className="code-view">
        <CodeEditor
          language={LANGUAGE[kind]}
          label={t("code.source", { name: item.name })}
          value={textOf(item)}
          catalog={catalog}
          onChange={change}
          reveal={reveal}
          markers={markers}
          wrap={wrap}
        />
        {"html" in item && preview && (
          <MarkupPreview
            project={project}
            markup={item}
            onLocate={(offset) => setReveal(openingTag(item.html, offset))}
            onIssues={setIssues}
          />
        )}
      </div>
      <CodeStructure source={textOf(item)} markup={kind === "markup"} onReveal={setReveal} />
      <CodeProperties kind={kind} item={item} project={project} />
    </TabView>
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
  return <CodeView key={item.id} kind={kind} item={item} project={project} />;
}
