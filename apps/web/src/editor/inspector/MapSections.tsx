import { useStore } from "zustand";
import { withTableCells, type GridNode } from "@ttb/core";
import { useProjectStore } from "../../state/context";
import { isMapTool } from "../canvas/paint";
import { useEditor } from "../editorStore";
import { CellSection } from "./CellSection";
import { CellsTableSection } from "./CellsTableSection";
import { GridSection } from "./GridSection";
import { TerrainSection } from "./TerrainSection";
import type { Setter } from "./types";

/** The grid as drawn: with its linked table's terrains and names. */
function useShownGrid(node: GridNode): GridNode {
  const store = useProjectStore();
  const tables = useStore(store, (s) => s.project!.tables);
  const terrains = useStore(store, (s) => s.project!.terrains);
  const table = tables.find((x) => x.id === node.cellsTable);
  return withTableCells(node, table, terrains);
}

/** Inspector sections of a map grid. */
export function MapSections({ node, set }: { node: GridNode; set: Setter }) {
  const shown = useShownGrid(node);
  // While painting a map the palette leads, so the brush colours are at hand.
  const painting = useEditor((s) => isMapTool(s.tool));
  return (
    <>
      {painting && <TerrainSection node={shown} />}
      <GridSection node={node} set={set} />
      <CellsTableSection node={node} set={set} />
      <CellSection node={shown} set={set} />
      {!painting && <TerrainSection node={shown} />}
    </>
  );
}
