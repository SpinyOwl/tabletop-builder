import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { useStore } from "zustand";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { useOpenProject } from "../state/useOpenProject";
import { Canvas } from "./Canvas";
import { getComponent } from "./commands";
import { EditorBar } from "./EditorBar";
import { useEditor } from "./editorStore";
import { StatusBar } from "./StatusBar";
import { useRenderContext } from "./useRenderContext";

export function EditorPage() {
  const { projectId = "", componentId = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  const reset = useEditor((s) => s.reset);

  useEffect(() => {
    reset();
  }, [componentId, reset]);

  if (missing) {
    return (
      <div className="page">
        <p>{t("project.notFound")}</p>
        <Link to="/">{t("project.toLibrary")}</Link>
      </div>
    );
  }
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  if (!getComponent(project, componentId)) {
    return (
      <div className="page">
        <p>{t("editor.componentNotFound")}</p>
        <Link to={`/p/${projectId}`}>{t("common.back")}</Link>
      </div>
    );
  }
  return <Editor componentId={componentId} />;
}

function Editor({ componentId }: { componentId: string }) {
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const component = getComponent(project, componentId)!;
  const renderCtx = useRenderContext(project);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);

  return (
    <div className="editor">
      <EditorBar component={component} />
      <div className="editor-body">
        <section className="stage">
          <Canvas
            componentId={componentId}
            renderCtx={renderCtx}
            onPlaceImage={() => undefined}
            onCursor={setCursor}
          />
          <StatusBar component={component} cursor={cursor} />
        </section>
      </div>
    </div>
  );
}
