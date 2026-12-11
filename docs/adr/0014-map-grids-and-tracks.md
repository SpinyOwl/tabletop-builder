# 0014. Map cells live in the grid node; tracks are a node type

- Status: Accepted
- Date: 2026-12-10

## Context

Boards need hex and square maps with painted terrain, removed cells and named places, and score or race tracks whose spaces later serve as snap points in Play (stage 6) and the sandbox (stage 8). The grid node only knew `kind`, size and a numbering flag, and hex maths lived inside the SVG renderer.

## Decision

- Grid geometry is pure code in `core/grid`: offset coordinates are stored (what people read and type, "0302"), axial/cube maths does neighbours, distance and point-to-cell, after [Red Blob Games](https://www.redblobgames.com/grids/hexagons/). The renderer, the editor brush and later Play use the same functions.
- A grid stores its cells itself: `cells` keyed `"col,row"` → `{ terrain?, off?, label? }`; only cells that differ from a bare one are kept. Hexes add `orientation` (pointy/flat), `offset` (odd/even) and `shape` (rect/hexagon); `labels` picks the coordinate format (none, 0101, A1, q,r).
- Terrains are a project palette (`Project.terrains`: id, name, fill, icon code), so one change recolours every map.
- A track is its own node type, `track`: path `edge`, `snake` or `custom` (`d`), space count, shape, size, numbering start and step, highlight every N, labels rotated along the path or upright, own labels per space. Pure `trackSpaces()` returns the spaces' centres, directions and labels.

## Consequences

- Schema version 4: `numbering: true` grids become `labels: "colrow"`, old `hex` grids are pointy with odd rows shifted, which is how they were drawn; `terrains` starts empty. The `track` node is new and needs no migration.
- A map is edited where it is drawn (brush, eraser, label tool on the canvas) and travels with the component; a large map is one node with a few hundred small cell records.
- Cells from a table (a "Cell", "Terrain", "Label" sheet) can be added later as a binding without changing this shape.
