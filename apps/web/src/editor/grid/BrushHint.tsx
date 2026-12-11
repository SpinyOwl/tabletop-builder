import { useStore } from "zustand";
import { Paintbrush } from "lucide-react";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { Icon } from "../../ui/Icon";
import { useEditor } from "../editorStore";
import { missingDefaults } from "./terrains";

/**
 * Next to the map tools while the brush has nothing to paint with: says so
 * and adds the standard terrains in one click, picking the first as the brush.
 */
export function BrushHint() {
  const { t } = useI18n();
  const store = useProjectStore();
  const empty = useStore(store, (s) => s.project!.terrains.length === 0);
  const brushing = useEditor((s) => s.tool === "brush");
  if (!brushing || !empty) return null;
  const addDefaults = () => {
    const defaults = missingDefaults([], (id) => t(`terrain.${id}`));
    store.getState().update((d) => void d.terrains.push(...defaults));
    useEditor.getState().setBrush(defaults[0]!.id);
  };
  return (
    <span className="brush-hint" role="status" title={t("terrain.empty")}>
      <Icon of={Paintbrush} size={14} />
      <span className="tb-label">{t("terrain.empty")}</span>
      <button type="button" className="btn small" onClick={addDefaults}>
        {t("terrain.defaults")}
      </button>
    </span>
  );
}
