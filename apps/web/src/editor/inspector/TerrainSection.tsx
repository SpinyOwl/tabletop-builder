import { useStore } from "zustand";
import { Ban, Plus, Trash2 } from "lucide-react";
import type { GridNode, Project, Terrain } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { Icon } from "../../ui/Icon";
import { ColorField, Section, TextField } from "../fields";
import { useEditor } from "../editorStore";
import { OFF, missingDefaults, newTerrain, terrainCounts } from "../grid/terrains";
import { Hint } from "../../ui/Hint";

type EditTerrain = (id: string, edit: (t: Terrain, p: Project) => void) => void;

function Swatch(props: { value: string; label: string; fill?: string | undefined; count: number }) {
  const brush = useEditor((s) => s.brush);
  const setBrush = useEditor((s) => s.setBrush);
  return (
    <button
      type="button"
      className="terrain-swatch"
      aria-pressed={brush === props.value}
      onClick={() => setBrush(props.value)}
    >
      {props.fill ? <i style={{ background: props.fill }} /> : <Icon of={Ban} size={12} />}
      <span>{props.label}</span>
      <small>{props.count}</small>
    </button>
  );
}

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
  const terrains = useStore(store, (s) => s.project!.terrains);
  const update = useStore(store, (s) => s.update);
  const brush = useEditor((s) => s.brush);
  const setBrush = useEditor((s) => s.setBrush);
  const counts = terrainCounts(node);
  const edit: EditTerrain = (id, change) =>
    update((d) => {
      const x = d.terrains.find((y) => y.id === id);
      if (x) change(x, d);
    });
  const add = () => {
    const terrain = newTerrain(t("terrain.new"));
    update((d) => void d.terrains.push(terrain));
    setBrush(terrain.id);
  };
  const defaults = missingDefaults(terrains, (id) => t(`terrain.${id}`));
  const active = terrains.find((x) => x.id === brush);
  return (
    <Section title={t("terrain.title")}>
      <div className="terrain-swatches">
        {terrains.map((x) => (
          <Swatch
            key={x.id}
            value={x.id}
            label={x.name}
            fill={x.fill}
            count={counts.get(x.id) ?? 0}
          />
        ))}
        <Swatch value={OFF} label={t("terrain.off")} count={counts.get(OFF) ?? 0} />
      </div>
      {active && <TerrainFields terrain={active} edit={edit} />}
      <div className="terrain-actions">
        <button type="button" className="btn small" onClick={add}>
          <Icon of={Plus} size={12} /> {t("terrain.add")}
        </button>
        {defaults.length > 0 && (
          <button
            type="button"
            className="btn small"
            onClick={() => update((d) => void d.terrains.push(...defaults))}
          >
            {t("terrain.defaults")}
          </button>
        )}
      </div>
      <Hint className="i-hint" text={t("terrain.hint")} />
    </Section>
  );
}
