import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { useStore } from "zustand";
import { resolveTemplate, type Node } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { useOpenProject } from "../state/useOpenProject";
import { Slot } from "../workbench/slots";
import { Canvas } from "./Canvas";
import { addNodes, getTemplate } from "./commands";
import { useEditor } from "./editorStore";
import { hasGrid } from "./grid/brush";
import type { Rig } from "./insertables";
import { PlayButton } from "./parts/PlayButton";
import { Inspector } from "./Inspector";
import { LayersPanel } from "./LayersPanel";
import { PartsPanel } from "./parts/PartsPanel";
import { CardStrip } from "./preview/CardStrip";
import { PreviewDataBar } from "./preview/PreviewDataBar";
import { useCardEdits } from "./preview/useCardEdits";
import { useVariantEdits } from "./preview/useVariantEdits";
import { usePreviewCard } from "./preview/usePreviewCard";
import { SideSwitch } from "./SideSwitch";
import { useEditorShortcuts } from "./shortcuts";
import { StatusBar } from "./StatusBar";
import { ToolPalette } from "./ToolPalette";
import { CanvasToolBar } from "./toolbar/CanvasToolBar";
import { usePlaceImage } from "./usePlaceImage";
import { useRenderContext } from "./useRenderContext";
import { useShapeEditor } from "./shape/shapeStore";
import { PliesPanel } from "./plies/PliesPanel";
import { usePlyEditor } from "./plies/plyStore";
import { usePlyRenderContext } from "./plies/usePlyRenderContext";

export function EditorPage() {
  const { projectId = "", templateId = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  const reset = useEditor((s) => s.reset);
  const resetShape = useShapeEditor((s) => s.reset);
  const resetPlies = usePlyEditor((s) => s.reset);

  useEffect(() => {
    reset();
    resetShape();
    resetPlies();
  }, [templateId, reset, resetShape, resetPlies]);

  if (missing) {
    return (
      <div className="page">
        <p>{t("project.notFound")}</p>
        <Link to="/">{t("project.toLibrary")}</Link>
      </div>
    );
  }
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  if (!getTemplate(project, templateId)) {
    return (
      <div className="page">
        <p>{t("editor.templateNotFound")}</p>
        <Link to={`/p/${projectId}`}>{t("common.back")}</Link>
      </div>
    );
  }
  return <EditorOrShape templateId={templateId} />;
}

/** The Shape mode is loaded on first use: most sessions never open it. */
const ShapeMode = lazy(() => import("./shape/ShapeMode").then((m) => ({ default: m.ShapeMode })));

/** The template's content editor, or its Shape mode. */
function EditorOrShape({ templateId }: { templateId: string }) {
  const project = useStore(useProjectStore(), (s) => s.project)!;
  const shapeMode = useShapeEditor((s) => s.active);
  const renderCtx = useRenderContext(project);
  if (!shapeMode) return <Editor templateId={templateId} />;
  const template = getTemplate(project, templateId)!;
  return (
    <Suspense fallback={null}>
      <ShapeMode
        template={template}
        renderCtx={renderCtx}
        maps={project}
        sideSwitch={<SideSwitch template={template} />}
      />
    </Suspense>
  );
}

/** What the mat's marks mean; shown with the guides. */
function MatLegend() {
  const { t } = useI18n();
  const show = useEditor((s) => s.showGuides);
  return show ? <p className="mat-legend">{t("editor.matLegend")}</p> : null;
}

function Editor({ templateId }: { templateId: string }) {
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const stored = getTemplate(project, templateId)!;
  const template = useMemo(() => resolveTemplate(project, stored), [project, stored]);
  const preview = usePreviewCard(project, template, useRenderContext(project));
  const cardEdits = useCardEdits(templateId, preview);
  const variantEdits = useVariantEdits(stored);
  const edits = cardEdits.active ? cardEdits : variantEdits;
  const shown = cardEdits.active
    ? preview.card?.template
    : variantEdits.active
      ? template
      : undefined;
  const placeImage = usePlaceImage(template, edits.update);
  const canvasCtx = usePlyRenderContext(shown ?? template, preview.renderCtx);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const { t } = useI18n();
  useEditorShortcuts(store, templateId, () => void placeImage(), edits.update, {
    part: t("parts.newName"),
    ply: t("plies.newName"),
    basePly: t("plies.base"),
  });

  const insert = (nodes: Node[], rig?: Rig) => {
    const { side, selection, select } = useEditor.getState();
    const target = selection[selection.length - 1];
    edits.update((d) => {
      const c = getTemplate(d, templateId)!;
      addNodes(c, side, nodes, target, usePlyEditor.getState().active);
      if (rig && side === "face")
        rig(c, { plies: { base: t("plies.base"), backing: t("plies.backing") } });
    });
    // A rigged preset leads with its moving part: select that.
    select(rig ? [nodes[0]!.id] : nodes.map((n) => n.id));
  };

  return (
    <div className="editor">
      <Slot name="outline">
        <PliesPanel
          templateId={templateId}
          shown={shown}
          edits={edits}
          renderCtx={preview.renderCtx}
        />
        <LayersPanel templateId={templateId} onInsert={insert} shown={shown} edits={edits} />
        {!shown && <PartsPanel templateId={templateId} />}
      </Slot>
      <section className="stage">
        <div className="etool">
          <ToolPalette
            onPlaceImage={() => void placeImage()}
            onInsert={insert}
            mapTools={hasGrid(template)}
          />
          <div className="etool-end">
            <PlayButton projectId={project.id} template={stored} rowId={preview.card?.row.id} />
            <SideSwitch template={template} />
          </div>
        </div>
        <div className="stage-body">
          <Canvas
            templateId={templateId}
            renderCtx={canvasCtx}
            shown={shown}
            update={edits.update}
            onPlaceImage={(p) => void placeImage(p)}
            onCursor={setCursor}
          />
          <MatLegend />
          <CanvasToolBar template={shown ?? template} cursor={cursor} update={edits.update} />
        </div>
        <PreviewDataBar project={project} preview={preview} />
        <CardStrip preview={preview} />
      </section>
      <Slot name="properties">
        <Inspector
          templateId={templateId}
          edits={edits}
          cardOnly={cardEdits.active}
          shown={shown}
        />
      </Slot>
      <Slot name="status">
        <StatusBar template={template} cursor={cursor} maps={project} />
      </Slot>
    </div>
  );
}
