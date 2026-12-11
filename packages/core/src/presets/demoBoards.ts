import { addCellsTable } from "../grid/cellsTable";
import { cellKey, gridCells, type Cell } from "../grid/geometry";
import { newId } from "../model/factory";
import type { GridCell, GridNode } from "../model/node";
import type { Project } from "../model/project";
import type { Terrain } from "../model/terrain";
import { BOARD_SIZES, buildBoard } from "./boards";
import type { DemoText } from "./demoText";

type TerrainKey = keyof DemoText["terrains"];

const TERRAIN_LOOK: Readonly<Record<TerrainKey, Omit<Terrain, "id" | "name">>> = {
  meadow: { fill: "#c9dfa4" },
  forest: { fill: "#5f8f4e" },
  water: { fill: "#8fbfe0", icon: "water" },
  mountains: { fill: "#b7aa98", icon: "earth" },
};

function addTerrains(project: Project, names: DemoText["terrains"]): Record<TerrainKey, Terrain> {
  const keys = Object.keys(TERRAIN_LOOK) as TerrainKey[];
  const entries = keys.map((k) => [k, { id: newId("ter"), name: names[k], ...TERRAIN_LOOK[k] }]);
  const terrains = Object.fromEntries(entries) as Record<TerrainKey, Terrain>;
  project.terrains.push(...keys.map((k) => terrains[k]));
  return terrains;
}

/** A hand-made-looking map: a river down the middle, hills in one corner, woods in soft patches. */
function terrainAt({ col, row }: Cell, cols: number): TerrainKey {
  const river = Math.round(cols / 2 + Math.sin(row / 2) * 1.5);
  if (col === river) return "water";
  if (col > cols - 4 && row < 4) return "mountains";
  const woods = Math.sin(col * 0.9) + Math.cos(row * 0.6) + Math.sin((col + row) * 0.35);
  return woods > 0.9 ? "forest" : "meadow";
}

/** Corner cells cut off the map, so its edge looks irregular. */
const isCorner = ({ col, row }: Cell, cols: number, rows: number) =>
  (col === 0 || col === cols - 1) && (row === 0 || row === rows - 1);

function paintMap(
  grid: GridNode,
  terrains: Record<TerrainKey, Terrain>,
  places: DemoText["places"],
) {
  const { cols, rows } = grid;
  const labels: Record<string, string> = {
    [cellKey({ col: 1, row: rows - 3 })]: places.village,
    [cellKey({ col: cols - 2, row: 1 })]: places.tower,
    [cellKey({ col: 2, row: 1 })]: places.ruins,
    [cellKey({ col: cols - 3, row: rows - 2 })]: places.grove,
  };
  const cells: Record<string, GridCell> = {};
  for (const cell of gridCells(grid)) {
    const key = cellKey(cell);
    cells[key] = isCorner(cell, cols, rows)
      ? { off: true }
      : {
          terrain: terrains[terrainAt(cell, cols)].id,
          ...(labels[key] ? { label: labels[key] } : {}),
        };
  }
  grid.cells = cells;
}

/**
 * Demo boards: a large hex map over several sheets whose terrains and place
 * names live in a table, a square arena and a score track. Mutates the project.
 */
export function addDemoBoards(project: Project, text: DemoText): void {
  const terrains = addTerrains(project, text.terrains);
  const a2 = BOARD_SIZES.find((s) => s.id === "a2")!;
  const map = buildBoard({ kind: "hexMap", name: text.boards.map, ...a2 });
  const grid = map.face.children.find((n): n is GridNode => n.type === "grid")!;
  paintMap(grid, terrains, text.places);
  grid.cellsTable = addCellsTable(project, grid, text.boards.cells).id;

  const arena = BOARD_SIZES.find((s) => s.id === "sq254")!;
  const track = { width: 420, height: 297 };
  project.components.push(
    map,
    buildBoard({ kind: "squareMap", name: text.boards.arena, ...arena }),
    buildBoard({ kind: "scoreTrack", name: text.boards.track, ...track }),
  );
}
