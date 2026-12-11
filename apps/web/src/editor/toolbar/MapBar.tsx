import { useStore } from "zustand";
import { withGridTables, type Component } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import type { Pt } from "../canvas/geometry";
import { sideRoot } from "../commands";
import { useEditor } from "../editorStore";
import { brushTarget } from "../grid/brushTarget";
import { terrainCounts } from "../grid/terrains";
import { BrushControls } from "./BrushControls";
import { TerrainPalette } from "./TerrainPalette";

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
      {tool === "brush" && <TerrainPalette counts={target && terrainCounts(target)} />}
      {tool === "cellEraser" && <span className="cb-text">{t("toolbar.cellEraserHint")}</span>}
      {tool === "cellLabel" && <span className="cb-text">{t("toolbar.cellLabelHint")}</span>}
      {tool !== "cellLabel" && <BrushControls kind={target?.kind ?? "hex"} />}
    </>
  );
}
