import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useStore } from "zustand";
import { findComponent, resolveComponent, type Component } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { ensureSide, getComponent } from "./commands";
import { useEditor, type SideView } from "./editorStore";

const VIEWS: SideView[] = ["face", "back", "both"];

/** Opens the shared back drawn behind the component, which is edited on its own. */
function SharedBackLink({ back }: { back: Component }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const projectId = useStore(useProjectStore(), (s) => s.project!.id);
  const setSideView = useEditor((s) => s.setSideView);
  const sideView = useEditor((s) => s.sideView);
  useEffect(() => {
    if (sideView !== "face") setSideView("face");
  }, [sideView, setSideView]);
  return (
    <div className="seg" role="group" aria-label={t("editor.side")}>
      <button type="button" aria-pressed>
        {t("side.face")}
      </button>
      <button
        type="button"
        title={t("back.open")}
        onClick={() => void navigate(`/p/${projectId}/c/${back.id}`)}
      >
        {t("back.openNamed", { name: back.name })} ↗
      </button>
    </div>
  );
}

/**
 * Shows the face, the back or both side by side; the back is added when first
 * shown. With a shared back there is no own back side: a button opens it.
 */
export function SideSwitch({ component }: { component: Component }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const project = useStore(store, (s) => s.project!);
  const sideView = useEditor((s) => s.sideView);
  const setSideView = useEditor((s) => s.setSideView);
  const shared = resolveComponent(project, component).sharedBack;
  const back = shared && findComponent(project, shared);
  if (back) return <SharedBackLink back={back} />;
  const choose = (view: SideView) => {
    if (view !== "face" && !component.back) {
      store.getState().update((d) => void ensureSide(getComponent(d, component.id)!, "back"));
    }
    setSideView(view);
  };
  return (
    <div className="seg" role="group" aria-label={t("editor.side")}>
      {VIEWS.map((view) => (
        <button
          key={view}
          type="button"
          aria-pressed={sideView === view}
          onClick={() => choose(view)}
        >
          {t(`side.${view}`)}
        </button>
      ))}
    </div>
  );
}
