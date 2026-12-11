import { addColumn, addRow } from "../data/tableEdits";
import type { Localized } from "../model/common";
import { TableSchema, type Column, type Row, type Table } from "../model/data";
import { newId } from "../model/factory";
import type { GridCell, GridNode, GroupNode, Node } from "../model/node";
import type { Project } from "../model/project";
import type { Terrain } from "../model/terrain";
import { cellKey, gridCells, parseCellKey, type Cell } from "./geometry";
import { cellLabel, type CellLabelFormat } from "./labels";

/**
 * A map kept in a table: one row per cell, edited in the table tab, a CSV
 * file or a Google Sheet. Columns are found by name, in any letter case.
 */
export const CELLS_COLUMNS = { cell: "Cell", terrain: "Terrain", label: "Label" } as const;
type CellsField = keyof typeof CELLS_COLUMNS;

/** What a cell edit changes in the table: `null` / "" clears, absent keeps. */
export interface CellPatch {
  terrain?: Terrain | null;
  label?: string;
}

const norm = (s: string) => s.replace(/\s+/g, "").toLowerCase();

function columnOf(table: Table, field: CellsField): Column | undefined {
  return table.columns.find((c) => norm(c.name) === norm(CELLS_COLUMNS[field]));
}

const ensureColumn = (table: Table, field: CellsField): Column =>
  columnOf(table, field) ?? addColumn(table, CELLS_COLUMNS[field]);

/** A cell's text; in a translated column, the first language that has one. */
function plainText(value: Localized | undefined): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "object") return String(value);
  return String(Object.values(value).find((v) => v !== "" && v !== null) ?? "");
}

/** How the "Cell" column names cells: the grid's printed labels, 0101 when it prints none. */
export const cellRefFormat = (grid: GridNode): CellLabelFormat =>
  grid.labels === "none" ? "colrow" : grid.labels;

const REF_FORMATS: readonly CellLabelFormat[] = ["colrow", "a1", "axial"];

/** Every way to write each cell of the grid (0101, A1, q,r) → the cell. */
function cellIndex(grid: GridNode): Map<string, Cell> {
  const index = new Map<string, Cell>();
  for (const cell of gridCells(grid))
    for (const format of REF_FORMATS) index.set(norm(cellLabel(grid, cell, format)), cell);
  return index;
}

function terrainNamed(value: string, terrains: readonly Terrain[]): Terrain | undefined {
  const name = norm(value);
  return name ? terrains.find((t) => norm(t.name) === name || t.id === value) : undefined;
}

/** The cells the table describes, keyed like `GridNode.cells`; rows naming no cell are skipped. */
export function tableCells(
  grid: GridNode,
  table: Table,
  terrains: readonly Terrain[],
): Record<string, GridCell> {
  const ref = columnOf(table, "cell");
  if (!ref) return {};
  const [terrainCol, labelCol] = [columnOf(table, "terrain"), columnOf(table, "label")];
  const index = cellIndex(grid);
  const cells: Record<string, GridCell> = {};
  for (const row of table.rows) {
    const cell = index.get(norm(plainText(row.cells[ref.id])));
    if (!cell) continue;
    const terrain = terrainCol && terrainNamed(plainText(row.cells[terrainCol.id]), terrains);
    const label = labelCol && plainText(row.cells[labelCol.id]);
    cells[cellKey(cell)] = { ...(terrain && { terrain: terrain.id }), ...(label && { label }) };
  }
  return cells;
}

/**
 * The grid as drawn: with a linked table its terrains and names come from the
 * table and only cut-out cells (`off`) from the node.
 */
export function withTableCells(
  grid: GridNode,
  table: Table | undefined,
  terrains: readonly Terrain[],
): GridNode {
  if (!grid.cellsTable || table?.id !== grid.cellsTable) return grid;
  const cells: Record<string, GridCell> = {};
  for (const [key, c] of Object.entries(grid.cells)) if (c.off) cells[key] = { off: true };
  for (const [key, c] of Object.entries(tableCells(grid, table, terrains)))
    cells[key] = { ...cells[key], ...c };
  return { ...grid, cells };
}

type MapSources = Pick<Project, "tables" | "terrains">;

function linkNode(node: Node, project: MapSources): Node {
  if (node.type === "grid") {
    const table = project.tables.find((t) => t.id === node.cellsTable);
    return withTableCells(node, table, project.terrains);
  }
  if (node.type !== "group") return node;
  const children = node.children.map((c) => linkNode(c, project));
  return children.every((c, i) => c === node.children[i]) ? node : { ...node, children };
}

/** The side tree as drawn: every grid in its groups with its linked table's cells. */
export const withGridTables = (root: GroupNode, project: MapSources): GroupNode =>
  linkNode(root, project) as GroupNode;

function rowOf(table: Table, grid: GridNode, ref: Column, cell: Cell): Row | undefined {
  const index = cellIndex(grid);
  const key = cellKey(cell);
  return table.rows.find((r) => {
    const at = index.get(norm(plainText(r.cells[ref.id])));
    return at !== undefined && cellKey(at) === key;
  });
}

/** Writes a cell's terrain and/or name into the table, adding the row and columns it needs. */
export function writeTableCell(table: Table, grid: GridNode, cell: Cell, patch: CellPatch): void {
  const ref = ensureColumn(table, "cell");
  const row =
    rowOf(table, grid, ref, cell) ??
    addRow(table, { [ref.id]: cellLabel(grid, cell, cellRefFormat(grid)) });
  if (patch.terrain !== undefined)
    row.cells[ensureColumn(table, "terrain").id] = patch.terrain?.name ?? "";
  if (patch.label !== undefined) row.cells[ensureColumn(table, "label").id] = patch.label;
}

/** Fills an empty table with the grid's own painted cells, so linking keeps the map. */
export function fillCellsTable(table: Table, grid: GridNode, terrains: readonly Terrain[]): void {
  for (const column of ["cell", "terrain", "label"] as const) ensureColumn(table, column);
  for (const [key, c] of Object.entries(grid.cells)) {
    const cell = parseCellKey(key);
    if (!cell || (!c.terrain && !c.label)) continue;
    const terrain = terrains.find((t) => t.id === c.terrain) ?? null;
    writeTableCell(table, grid, cell, { terrain, label: c.label ?? "" });
  }
}

/** A new table holding the grid's painted map; set it as the grid's `cellsTable` to link it. */
export function addCellsTable(project: Project, grid: GridNode, name: string): Table {
  const table = TableSchema.parse({ id: newId("t"), name, columns: [], rows: [] });
  fillCellsTable(table, grid, project.terrains);
  project.tables.push(table);
  return table;
}
