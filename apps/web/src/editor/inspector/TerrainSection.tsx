import { useStore } from "zustand";
import { Plus, Trash2 } from "lucide-react";
import type { GridNode, Project, Terrain } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { Icon } from "../../ui/Icon";
import { ColorField, Section, TextField } from "../fields";
import { useEditor } from "../editorStore";
import { OFF, effectiveBrush, terrainCounts } from "../grid/terrains";
import { useTerrainActions } from "../grid/useTerrainActions";
import { TerrainSwatch } from "../grid/TerrainSwatch";
import { Hint } from "../../ui/Hint";

type EditTerrain = (id: string, edit: (t: Terrain, p: Project) => void) => void;

function TerrainFields({ terrain, edit }: { terrain: Terrain; edit: EditTerrain }) {
  const { t } = useI18n();
  const setBrush = useEditor((s) => s.setBrush);
  const remove = () => {
    edit(terrain.id, (_, p) => {
      p.terrains = p.terrains.filter((x) => x.id !== terrain.id);
    });
    setBrush(OFF);
  };
  return (
    <>
      <TextField
        label={t("terrain.name")}
        value={terrain.name}
        onChange={(v) => edit(terrain.id, (x) => void (x.name = v))}
      />
      <div className="f-pair">
        <ColorField
          label={t("editor.fill")}
          value={terrain.fill}
          onChange={(v) => v && edit(terrain.id, (x) => void (x.fill = v))}
        />
        <TextField
          label={t("terrain.icon")}
          value={terrain.icon ?? ""}
          onChange={(v) => edit(terrain.id, (x) => void (x.icon = v.trim() || undefined))}
        />
      </div>
      <button type="button" className="btn small danger" onClick={remove}>
        <Icon of={Trash2} size={12} /> {t("terrain.delete")}
      </button>
    </>
  );
}

/** The project's terrain palette with per-grid counts; a swatch picks the brush. */
export function TerrainSection({ node }: { node: GridNode }) {
  const { t } = useI18n();
  const store = useProjectStore();
  const update = useStore(store, (s) => s.update);
  const brush = useEditor((s) => s.brush);
  const { terrains, add, addDefaults, canAddDefaults } = useTerrainActions();
  const counts = terrainCounts(node);
  const edit: EditTerrain = (id, change) =>
    update((d) => {
      const x = d.terrains.find((y) => y.id === id);
      if (x) change(x, d);
    });
  const current = effectiveBrush(brush, terrains);
  const active = terrains.find((x) => x.id === current);
  return (
    <Section title={t("terrain.title")}>
      <div className="terrain-swatches">
        {terrains.map((x) => (
          <TerrainSwatch
            key={x.id}
            value={x.id}
            label={x.name}
            fill={x.fill}
            count={counts.get(x.id) ?? 0}
            active={current === x.id}
          />
        ))}
        <TerrainSwatch
          value={OFF}
          label={t("terrain.off")}
          count={counts.get(OFF) ?? 0}
          active={current === OFF}
        />
      </div>
      {active && <TerrainFields terrain={active} edit={edit} />}
      <div className="terrain-actions">
        <button type="button" className="btn small" onClick={add}>
          <Icon of={Plus} size={12} /> {t("terrain.add")}
        </button>
        {canAddDefaults && (
          <button type="button" className="btn small" onClick={addDefaults}>
            {t("terrain.defaults")}
          </button>
        )}
      </div>
      <Hint className="i-hint" text={t("terrain.hint")} />
    </Section>
  );
}
