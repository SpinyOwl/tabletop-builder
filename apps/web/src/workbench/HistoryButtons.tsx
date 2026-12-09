import { Redo2, Undo2 } from "lucide-react";
import { useStore } from "zustand";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { Icon } from "../ui/Icon";

/** Project-wide undo and redo. */
export function HistoryButtons() {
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
        <Icon of={Undo2} />
      </button>
      <button
        type="button"
        className="icon-btn"
        title={`${t("editor.redo")} (Ctrl+Shift+Z)`}
        aria-label={t("editor.redo")}
        disabled={!canRedo}
        onClick={() => store.getState().redo()}
      >
        <Icon of={Redo2} />
      </button>
    </div>
  );
}
