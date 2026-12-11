import { useState } from "react";
import { Pencil, Plus, type LucideIcon } from "lucide-react";
import { useI18n } from "../../i18n/useI18n";
import { Icon } from "../../ui/Icon";
import { useEditor } from "../editorStore";
import { TERRAIN_KEYS } from "../grid/mapKeys";
import { OFF, effectiveBrush } from "../grid/terrains";
import { TerrainSwatch } from "../grid/TerrainSwatch";
import { useTerrainActions } from "../grid/useTerrainActions";
import { TerrainPopover } from "./TerrainPopover";

/** An icon button of the bar, named by its tooltip. */
function BarButton({ icon, label, onClick }: { icon: LucideIcon; label: string; onClick(): void }) {
  return (
    <button type="button" className="icon-btn" title={label} aria-label={label} onClick={onClick}>
      <Icon of={icon} size={14} />
    </button>
  );
}

/** The terrain palette as brush buttons, with the cell counts of the target grid. */
export function TerrainPalette({ counts }: { counts: Map<string, number> | undefined }) {
  const { t } = useI18n();
  const brush = useEditor((s) => s.brush);
  const { terrains, add, addDefaults } = useTerrainActions();
  const [editing, setEditing] = useState(false);
  const current = effectiveBrush(brush, terrains);
  const active = terrains.find((x) => x.id === current);
  if (terrains.length === 0) {
    return (
      <>
        <span className="cb-text warn">{t("terrain.empty")}</span>
        <button type="button" className="btn small" onClick={addDefaults}>
          {t("terrain.defaults")}
        </button>
      </>
    );
  }
  const edit = () => setEditing(true);
  const addAndEdit = () => {
    add();
    edit();
  };
  return (
    <>
      {terrains.map((x, i) => (
        <TerrainSwatch
          key={x.id}
          value={x.id}
          label={x.name}
          fill={x.fill}
          count={counts?.get(x.id) ?? 0}
          active={current === x.id}
          onEdit={edit}
          hotkey={TERRAIN_KEYS[i]}
        />
      ))}
      <TerrainSwatch
        value={OFF}
        label={t("terrain.off")}
        count={counts?.get(OFF) ?? 0}
        active={current === OFF}
        hotkey="map.terrainOff"
      />
      <BarButton icon={Plus} label={t("terrain.add")} onClick={addAndEdit} />
      {active && (
        <BarButton icon={Pencil} label={t("terrain.edit", { name: active.name })} onClick={edit} />
      )}
      {editing && active && <TerrainPopover terrain={active} onClose={() => setEditing(false)} />}
    </>
  );
}
