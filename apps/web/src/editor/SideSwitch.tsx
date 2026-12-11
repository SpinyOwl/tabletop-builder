import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useStore } from "zustand";
import { findTemplate, resolveTemplate, type Template } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { ensureSide, getTemplate } from "./commands";
import { useEditor, type SideView } from "./editorStore";
import { useShapeEditor } from "./shape/shapeStore";

const VIEWS: SideView[] = ["face", "back", "both"];

/** «Shape»: switches the tab to editing the outline the template is cut along. */
function ShapeModeButton() {
  const { t } = useI18n();
  const active = useShapeEditor((s) => s.active);
  const setActive = useShapeEditor((s) => s.setActive);
  return (
    <button
      type="button"
      aria-pressed={active}
      title={t("shape.modeHint")}
      data-tour="shape-mode"
      onClick={() => setActive(true)}
    >
      {t("shape.mode")}
    </button>
  );
}

/** Opens the shared back drawn behind the template, which is edited on its own. */
function SharedBackLink({ back }: { back: Template }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const projectId = useStore(useProjectStore(), (s) => s.project!.id);
  const setSideView = useEditor((s) => s.setSideView);
  const sideView = useEditor((s) => s.sideView);
  const shapeMode = useShapeEditor((s) => s.active);
  const leaveShape = useShapeEditor((s) => s.setActive);
  useEffect(() => {
    if (sideView !== "face") setSideView("face");
  }, [sideView, setSideView]);
  return (
    <div className="seg" role="group" aria-label={t("editor.side")}>
      <button type="button" aria-pressed={!shapeMode} onClick={() => leaveShape(false)}>
        {t("side.face")}
      </button>
      <button
        type="button"
        title={t("back.open")}
        onClick={() => void navigate(`/p/${projectId}/c/${back.id}`)}
      >
        {t("back.openNamed", { name: back.name })} ↗
      </button>
      <ShapeModeButton />
    </div>
  );
}

/**
 * Shows the face, the back or both side by side, or the Shape mode; the back
 * is added when first shown. With a shared back there is no own back side: a button opens it.
 */
export function SideSwitch({ template }: { template: Template }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const project = useStore(store, (s) => s.project!);
  const sideView = useEditor((s) => s.sideView);
  const setSideView = useEditor((s) => s.setSideView);
  const shapeMode = useShapeEditor((s) => s.active);
  const leaveShape = useShapeEditor((s) => s.setActive);
  const shared = resolveTemplate(project, template).sharedBack;
  const back = shared && findTemplate(project, shared);
  if (back) return <SharedBackLink back={back} />;
  const choose = (view: SideView) => {
    if (view !== "face" && !template.back) {
      store.getState().update((d) => void ensureSide(getTemplate(d, template.id)!, "back"));
    }
    setSideView(view);
    leaveShape(false);
  };
  return (
    <div className="seg" role="group" aria-label={t("editor.side")}>
      {VIEWS.map((view) => (
        <button
          key={view}
          type="button"
          aria-pressed={!shapeMode && sideView === view}
          onClick={() => choose(view)}
        >
          {t(`side.${view}`)}
        </button>
      ))}
      <ShapeModeButton />
    </div>
  );
}
