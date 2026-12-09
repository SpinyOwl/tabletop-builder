import { Link } from "react-router";
import { useStore } from "zustand";
import type { Component } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { ensureSide, getComponent } from "./commands";
import { useEditor, type Side } from "./editorStore";

const SIDES: Side[] = ["face", "back"];

function SideSwitch({ component }: { component: Component }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const side = useEditor((s) => s.side);
  const setSide = useEditor((s) => s.setSide);
  const choose = (s: Side) => {
    if (s === "back" && !component.back) {
      store.getState().update((d) => void ensureSide(getComponent(d, component.id)!, "back"));
    }
    setSide(s);
  };
  return (
    <div className="seg" role="group" aria-label={t("editor.side")}>
      {SIDES.map((s) => (
        <button key={s} type="button" aria-pressed={side === s} onClick={() => choose(s)}>
          {t(`side.${s}`)}
        </button>
      ))}
    </div>
  );
}

function HistoryButtons() {
  const store = useProjectStore();
  const { t } = useI18n();
  const canUndo = useStore(store, (s) => s.past.length > 0);
  const canRedo = useStore(store, (s) => s.future.length > 0);
  return (
    <div className="toolbar">
      <button
        type="button"
        className="icon-btn"
        title={`${t("editor.undo")} (Ctrl+Z)`}
        aria-label={t("editor.undo")}
        disabled={!canUndo}
        onClick={() => store.getState().undo()}
      >
        ↶
      </button>
      <button
        type="button"
        className="icon-btn"
        title={`${t("editor.redo")} (Ctrl+Shift+Z)`}
        aria-label={t("editor.redo")}
        disabled={!canRedo}
        onClick={() => store.getState().redo()}
      >
        ↷
      </button>
    </div>
  );
}

/** Top bar: back to the project, component name, side, undo/redo, save status. */
export function EditorBar({ component }: { component: Component }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const project = useStore(store, (s) => s.project)!;
  const status = useStore(store, (s) => s.status);
  return (
    <div className="editor-bar">
      <Link to={`/p/${project.id}`} className="crumb">
        ← {project.name}
      </Link>
      <strong className="editor-title">{component.name}</strong>
      <SideSwitch component={component} />
      <HistoryButtons />
      <span className="save-status mono muted" aria-live="polite">
        {t(`save.${status}`)}
      </span>
    </div>
  );
}
