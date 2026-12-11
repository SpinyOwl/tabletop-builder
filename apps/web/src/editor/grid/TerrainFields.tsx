import { useStore } from "zustand";
import { Trash2 } from "lucide-react";
import type { Project, Terrain } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { Icon } from "../../ui/Icon";
import { ColorField, TextField } from "../fields";
import { useEditor } from "../editorStore";
import { OFF } from "./terrains";

interface Props {
  terrain: Terrain;
  /** Called after the terrain left the palette. */
  onRemoved?(): void;
}

/** Changes to one terrain of the project palette. */
function useEditTerrain(id: string) {
  const store = useProjectStore();
  const update = useStore(store, (s) => s.update);
  return (change: (t: Terrain, p: Project) => void) =>
    update((d) => {
      const x = d.terrains.find((y) => y.id === id);
      if (x) change(x, d);
    });
}

/** Name, colour and icon of a project terrain, and its delete button. */
export function TerrainFields({ terrain, onRemoved }: Props) {
  const { t } = useI18n();
  const setBrush = useEditor((s) => s.setBrush);
  const edit = useEditTerrain(terrain.id);
  const remove = () => {
    edit((_, p) => void (p.terrains = p.terrains.filter((x) => x.id !== terrain.id)));
    setBrush(OFF);
    onRemoved?.();
  };
  return (
    <>
      <TextField
        label={t("terrain.name")}
        value={terrain.name}
        onChange={(v) => edit((x) => void (x.name = v))}
      />
      <div className="f-pair">
        <ColorField
          label={t("editor.fill")}
          value={terrain.fill}
          onChange={(v) => v && edit((x) => void (x.fill = v))}
        />
        <TextField
          label={t("terrain.icon")}
          value={terrain.icon ?? ""}
          onChange={(v) => edit((x) => void (x.icon = v.trim() || undefined))}
        />
      </div>
      <button type="button" className="btn small danger" onClick={remove}>
        <Icon of={Trash2} size={12} /> {t("terrain.delete")}
      </button>
    </>
  );
}
