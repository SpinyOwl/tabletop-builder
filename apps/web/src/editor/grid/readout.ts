import { cellKey, cellLabel, toAxial, type Terrain } from "@ttb/core";
import type { GridHit } from "./brush";

/** Short cell name: the grid's own label format, 0101 when it prints none. */
export function cellName({ grid, cell }: GridHit): string {
  return cellLabel(grid, cell, grid.labels === "none" ? "colrow" : grid.labels);
}

/** Status bar text for a hovered cell: "0302 · q 1, r 2 · Forest". */
export function cellReadout(hit: GridHit, terrains: readonly Terrain[], offLabel: string): string {
  const parts = [cellName(hit)];
  if (hit.grid.kind === "hex") {
    const { q, r } = toAxial(hit.grid, hit.cell);
    parts.push(`q ${q}, r ${r}`);
  }
  const c = hit.grid.cells[cellKey(hit.cell)];
  const terrain = c?.off ? offLabel : terrains.find((t) => t.id === c?.terrain)?.name;
  if (terrain) parts.push(terrain);
  if (c?.label) parts.push(c.label);
  return parts.join(" · ");
}
