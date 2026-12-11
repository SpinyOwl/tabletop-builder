import {
  cellKey,
  writeTableCell,
  type Cell,
  type GridNode,
  type Project,
  type Table,
} from "@ttb/core";
import type { Setter } from "../inspector/types";
import { OFF } from "./terrains";

/** The table a grid takes its cells from, if it links one that exists. */
export const linkedTable = (project: Project, grid: GridNode): Table | undefined =>
  grid.cellsTable === undefined ? undefined : project.tables.find((t) => t.id === grid.cellsTable);

/** Switches a cell of the grid itself off or back on; a cell left with nothing is dropped. */
function setOff(grid: GridNode, cell: Cell, off: boolean): void {
  const key = cellKey(cell);
  const others = Object.entries(grid.cells).filter(([k]) => k !== key);
  const own = Object.entries(grid.cells[key] ?? {}).filter(([field]) => field !== "off");
  if (off) own.push(["off", true]);
  grid.cells = Object.fromEntries(
    own.length ? [...others, [key, Object.fromEntries(own)]] : others,
  );
}

/**
 * Brush on a grid linked to a table: the terrain goes to the table, by name.
 * OFF cuts the cell out of the grid and leaves its row as it is.
 */
export function paintLinkedCell(
  project: Project,
  table: Table,
  grid: GridNode,
  cell: Cell,
  brush: string,
): void {
  setOff(grid, cell, brush === OFF);
  if (brush === OFF) return;
  const terrain = project.terrains.find((t) => t.id === brush) ?? null;
  writeTableCell(table, grid, cell, { terrain });
}

interface TextTarget {
  grid: GridNode;
  cell: Cell;
  /** Edits the grid node, as the inspector does. */
  set: Setter;
  /** Edits the project, where a linked table lives. */
  updateProject(recipe: (draft: Project) => void): void;
}

/**
 * Writes a cell's label or terrain (an id, empty for none): into the grid's
 * own cells, or into its linked table when it has one.
 */
export function cellTextSetter({ grid, cell, set, updateProject }: TextTarget) {
  return (field: "label" | "terrain", value: string) => {
    if (grid.cellsTable === undefined)
      return set(`cells.${cellKey(cell)}.${field}`, value || undefined);
    updateProject((d) => {
      const table = linkedTable(d, grid);
      const terrain = d.terrains.find((x) => x.id === value) ?? null;
      const patch = field === "label" ? { label: value } : { terrain };
      if (table) writeTableCell(table, grid, cell, patch);
    });
  };
}
