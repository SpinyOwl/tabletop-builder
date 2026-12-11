import { useStore } from "zustand";
import { Plus } from "lucide-react";
import { withGridTables, type Component } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { Icon } from "../../ui/Icon";
import type { Pt } from "../canvas/geometry";
import { sideRoot } from "../commands";
import { useEditor } from "../editorStore";
import { brushTarget } from "../grid/brushTarget";
import { OFF, effectiveBrush, terrainCounts } from "../grid/terrains";
import { TerrainSwatch } from "../grid/TerrainSwatch";
import { useTerrainActions } from "../grid/useTerrainActions";
import { BrushControls } from "./BrushControls";

interface Props {
  component: Component;
  cursor: Pt | null;
}

/** Names the grid the map tools act on; counts come from it. */
function useTarget({ component, cursor }: Props) {
  const store = useProjectStore();
  const maps = useStore(store, (s) => s.project!);
  const { side, selection } = useEditor();
  const root = sideRoot(component, side);
  return root && brushTarget(withGridTables(root, maps), selection, cursor);
}

/** The terrain palette as brush buttons, with the cell counts of the target grid. */
function Palette({ counts }: { counts: Map<string, number> | undefined }) {
  const { t } = useI18n();
  const brush = useEditor((s) => s.brush);
  const { terrains, add, addDefaults } = useTerrainActions();
  const current = effectiveBrush(brush, terrains);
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
  return (
    <>
      {[...terrains, { id: OFF, name: t("terrain.off"), fill: undefined }].map((x) => (
        <TerrainSwatch
          key={x.id}
          value={x.id}
          label={x.name}
          fill={x.fill}
          count={counts?.get(x.id) ?? 0}
          active={current === x.id}
        />
      ))}
      <button
        type="button"
        className="icon-btn"
        title={t("terrain.add")}
        aria-label={t("terrain.add")}
        onClick={add}
      >
        <Icon of={Plus} size={14} />
      </button>
    </>
  );
}

/**
 * Map tool bar: the target grid, then the palette for the brush or a hint for
 * the other map tools; the brush and the eraser also get their mode and size.
 */
export function MapBar(props: Props) {
  const { t } = useI18n();
  const tool = useEditor((s) => s.tool);
  const target = useTarget(props);
  return (
    <>
      <span className="cb-text" title={t("toolbar.targetHint")}>
        {target ? (target.name ?? t("node.grid")) : t("toolbar.noTarget")}
      </span>
      <span className="cb-sep" />
      {tool === "brush" && <Palette counts={target && terrainCounts(target)} />}
      {tool === "cellEraser" && <span className="cb-text">{t("toolbar.cellEraserHint")}</span>}
      {tool === "cellLabel" && <span className="cb-text">{t("toolbar.cellLabelHint")}</span>}
      {tool !== "cellLabel" && <BrushControls kind={target?.kind ?? "hex"} />}
    </>
  );
}
