import { useMemo } from "react";
import { useLocation, useParams } from "react-router";
import { FilePen, Lock } from "lucide-react";
import type { Project } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useOpenProject } from "../state/useOpenProject";
import { Icon } from "../ui/Icon";
import { TabView } from "../workbench/TabView";
import { activePath } from "../workbench/tabs";
import { useOpenTab } from "../workbench/tabsStore";
import {
  editorPathOfFile,
  sourceFileAt,
  sourceLanguage,
  sourcePathOf,
  type SourceFile,
} from "../workbench/sourceFiles";
import { CodeEditor } from "./CodeEditor";

/** The file's path, or a switch between the files of one resource (a table's .json and .csv). */
function FileSwitch({ file, onShow }: { file: SourceFile; onShow(path: string): void }) {
  const { t } = useI18n();
  if (file.siblings.length < 2) return <span className="mono source-path">{file.entry.path}</span>;
  return (
    <div className="seg" role="group" aria-label={t("source.files")}>
      {file.siblings.map((sibling) => (
        <button
          key={sibling.path}
          type="button"
          className="mono"
          aria-pressed={sibling === file.entry}
          // Siblings share a resource, so none is a binary asset without a source path.
          onClick={() => onShow(sourcePathOf(sibling)!)}
        >
          {sibling.path}
        </button>
      ))}
    </div>
  );
}

function SourceView({ project, file }: { project: Project; file: SourceFile }) {
  const { t } = useI18n();
  const show = useOpenTab(project.id);
  const editor = editorPathOfFile(file.entry);
  return (
    <TabView
      label={t("source.tools")}
      tools={
        <>
          <FileSwitch file={file} onShow={show} />
          <span className="muted source-readonly" title={t("source.readOnlyHint")}>
            <Icon of={Lock} size={12} />
            {t("source.readOnly")}
          </span>
        </>
      }
      end={
        editor !== undefined && (
          <button
            type="button"
            className="btn small"
            title={t("source.openEditor")}
            aria-label={t("source.openEditor")}
            onClick={() => show(editor)}
          >
            <Icon of={FilePen} size={14} />
            <span className="tb-label-late">{t("source.openEditor")}</span>
          </button>
        )
      }
    >
      <div className="code-view">
        <CodeEditor
          key={file.entry.path}
          language={sourceLanguage(file.entry.path)}
          label={t("code.source", { name: file.entry.path })}
          value={file.text}
        />
      </div>
    </TabView>
  );
}

/** A project file as text, exactly as it is saved to the project folder (src/…). */
export function SourcePage() {
  const { projectId = "" } = useParams();
  const { pathname } = useLocation();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  const path = activePath(pathname, projectId);
  const file = useMemo(() => project && sourceFileAt(project, path), [project, path]);
  if (missing) return <div className="page">{t("project.notFound")}</div>;
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  if (!file) return <div className="page">{t("source.notFound")}</div>;
  return <SourceView project={project} file={file} />;
}
