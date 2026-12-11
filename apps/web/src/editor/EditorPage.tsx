import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { useStore } from "zustand";
import { resolveComponent, type Node } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { useOpenProject } from "../state/useOpenProject";
import { Slot } from "../workbench/slots";
import { Canvas } from "./Canvas";
import { addNodes, getComponent } from "./commands";
import { useEditor } from "./editorStore";
import { hasGrid } from "./grid/brush";
import { InsertMenu, type Rig } from "./InsertMenu";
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
import { ToolbarOverflow } from "../ui/ToolbarOverflow";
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

/** What the mat's marks mean; shown with the guides. */
function MatLegend() {
  const { t } = useI18n();
  const show = useEditor((s) => s.showGuides);
  return show ? <p className="mat-legend">{t("editor.matLegend")}</p> : null;
}

function Editor({ componentId }: { componentId: string }) {
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const stored = getComponent(project, componentId)!;
  const component = useMemo(() => resolveComponent(project, stored), [project, stored]);
  const preview = usePreviewCard(project, component, useRenderContext(project));
  const cardEdits = useCardEdits(componentId, preview);
  const variantEdits = useVariantEdits(stored);
  const edits = cardEdits.active ? cardEdits : variantEdits;
  const shown = cardEdits.active
    ? preview.card?.component
    : variantEdits.active
      ? component
      : undefined;
  const placeImage = usePlaceImage(component, edits.update);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const { t } = useI18n();
  useEditorShortcuts(store, componentId, () => void placeImage(), edits.update, t("parts.newName"));

  const insert = (nodes: Node[], rig?: Rig) => {
    const { side, selection, select } = useEditor.getState();
    const target = selection[selection.length - 1];
    edits.update((d) => {
      const c = getComponent(d, componentId)!;
      addNodes(c, side, nodes, target);
      if (rig && side === "face") rig(c, { target });
    });
    // A rigged preset leads with its moving part (or window): select that.
    select(rig ? [nodes[0]!.id] : nodes.map((n) => n.id));
  };

  return (
    <div className="editor">
      <Slot name="outline">
        <LayersPanel componentId={componentId} onInsert={insert} shown={shown} edits={edits} />
        {!shown && <PartsPanel componentId={componentId} />}
      </Slot>
      <section className="stage">
        <div className="etool">
          <ToolPalette onPlaceImage={() => void placeImage()} mapTools={hasGrid(component)} />
          <InsertMenu onInsert={insert} />
          <ToolbarOverflow align="end">
            <PlayButton projectId={project.id} component={stored} rowId={preview.card?.row.id} />
            <SideSwitch component={component} />
          </ToolbarOverflow>
        </div>
        <div className="stage-body">
          <Canvas
            componentId={componentId}
            renderCtx={preview.renderCtx}
            shown={shown}
            update={edits.update}
            onPlaceImage={(p) => void placeImage(p)}
            onCursor={setCursor}
          />
          <MatLegend />
          <CanvasToolBar component={shown ?? component} cursor={cursor} update={edits.update} />
        </div>
        <PreviewDataBar project={project} preview={preview} />
        <CardStrip preview={preview} />
      </section>
      <Slot name="properties">
        <Inspector
          componentId={componentId}
          edits={edits}
          cardOnly={cardEdits.active}
          shown={shown}
        />
      </Slot>
      <Slot name="status">
        <StatusBar component={component} cursor={cursor} maps={project} />
      </Slot>
    </div>
  );
}
