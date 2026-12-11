import { gridCells, cellKey, newId, type GridNode, type Terrain } from "@ttb/core";

/** Brush value that switches a cell off instead of painting it. */
export const OFF = "off";

/** The standard palette: ids double as i18n keys `terrain.<id>`. */
export const DEFAULT_TERRAINS = [
  { id: "meadow", fill: "#cfe0a8" },
  { id: "forest", fill: "#86b06f" },
  { id: "hills", fill: "#c9b98f" },
  { id: "mountains", fill: "#a39486" },
  { id: "water", fill: "#8dbbd8" },
  { id: "swamp", fill: "#9aa886" },
] as const;

export type DefaultTerrainId = (typeof DEFAULT_TERRAINS)[number]["id"];

/** Standard terrains not yet in the palette, named in the UI language. */
export function missingDefaults(
  existing: readonly Terrain[],
  name: (id: DefaultTerrainId) => string,
): Terrain[] {
  const have = new Set(existing.map((t) => t.id));
  return DEFAULT_TERRAINS.filter((d) => !have.has(d.id)).map((d) => ({ ...d, name: name(d.id) }));
}

/** What the brush paints with: the picked value, else the first terrain. */
export function effectiveBrush(brush: string, terrains: readonly Terrain[]): string | undefined {
  return brush || terrains[0]?.id;
}

export function newTerrain(name: string): Terrain {
  return { id: newId("t"), name, fill: "#d8d4c8" };
}

/** How many cells of the grid each terrain (and OFF) covers. */
export function terrainCounts(node: GridNode): Map<string, number> {
  const counts = new Map<string, number>();
  for (const cell of gridCells(node)) {
    const c = node.cells[cellKey(cell)];
    const key = c?.off ? OFF : c?.terrain;
    if (key !== undefined) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}
