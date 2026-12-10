import type { Component } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { ensureSide, getComponent } from "./commands";
import { useEditor, type SideView } from "./editorStore";

const VIEWS: SideView[] = ["face", "back", "both"];

/** Shows the face, the back or both side by side; the back is added when first shown. */
export function SideSwitch({ component }: { component: Component }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const sideView = useEditor((s) => s.sideView);
  const setSideView = useEditor((s) => s.setSideView);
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
