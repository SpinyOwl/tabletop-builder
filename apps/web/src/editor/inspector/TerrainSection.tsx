import type { GridNode } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { Section } from "../fields";
import { useEditor } from "../editorStore";
import { OFF, effectiveBrush, terrainCounts } from "../grid/terrains";
import { useTerrainActions } from "../grid/useTerrainActions";
import { TerrainSwatch } from "../grid/TerrainSwatch";
import { Hint } from "../../ui/Hint";

/** Cell counts of the grid per terrain; a swatch picks the brush, editing is in the canvas bar. */
export function TerrainSection({ node }: { node: GridNode }) {
  const { t } = useI18n();
  const brush = useEditor((s) => s.brush);
  const { terrains, addDefaults } = useTerrainActions();
  const counts = terrainCounts(node);
  const current = effectiveBrush(brush, terrains);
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
      {terrains.length === 0 && (
        <div className="terrain-actions">
          <button type="button" className="btn small" onClick={addDefaults}>
            {t("terrain.defaults")}
          </button>
        </div>
      )}
      <Hint className="i-hint" text={t("terrain.hint")} />
    </Section>
  );
}
