import { useStore } from "zustand";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { useEditor } from "../editorStore";
import { missingDefaults, newTerrain } from "./terrains";

/** Adding terrains to the project palette, from the inspector or the canvas tool bar. */
export function useTerrainActions() {
  const { t } = useI18n();
  const store = useProjectStore();
  const terrains = useStore(store, (s) => s.project!.terrains);
  const update = useStore(store, (s) => s.update);
  const setBrush = useEditor((s) => s.setBrush);
  const defaults = missingDefaults(terrains, (id) => t(`terrain.${id}`));

  /** A new terrain, made the brush. */
  const add = () => {
    const terrain = newTerrain(t("terrain.new"));
    update((d) => void d.terrains.push(terrain));
    setBrush(terrain.id);
  };

  /** The standard terrains still missing; on an empty palette the first becomes the brush. */
  const addDefaults = () => {
    const wasEmpty = terrains.length === 0;
    update((d) => void d.terrains.push(...defaults));
    if (wasEmpty && defaults[0]) setBrush(defaults[0].id);
  };

  return { terrains, add, addDefaults, canAddDefaults: defaults.length > 0 };
}
