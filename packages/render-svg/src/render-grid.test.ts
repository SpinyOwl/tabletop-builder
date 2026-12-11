import { describe, expect, it } from "vitest";
import { createNode, TableSchema, type Terrain } from "@ttb/core";
import { createContext } from "./context";
import { toSvgString } from "./el";
import { renderGrid } from "./render-grid";
import { Defs, type Paint } from "./state";

const terrains = new Map<string, Terrain>([
  ["forest", { id: "forest", name: "Forest", fill: "#86b06f", icon: "tree" }],
  ["water", { id: "water", name: "Water", fill: "#8dbbd8" }],
]);
const mapTable = TableSchema.parse({
  id: "map",
  name: "Map",
  columns: [
    { id: "c", name: "Cell" },
    { id: "t", name: "Terrain" },
    { id: "l", name: "Label" },
  ],
  rows: [{ id: "r", cells: { c: "B2", t: "Water", l: "Lake" } }],
});
const ctx = createContext({
  terrains,
  tables: new Map([["map", mapTable]]),
  icons: new Map([["tree", "asset-tree"]]),
  assetHref: (id) => `data:${id}`,
});

const draw = (init: Record<string, unknown>, paint: Paint = "normal") => {
  const node = createNode({ type: "grid", kind: "hex", cols: 3, rows: 2, cell: 10, ...init });
  const s = { ctx, defs: new Defs(), paint, renderNode: () => null };
  return toSvgString(renderGrid(node, s));
};
const cellCount = (svg: string) => svg.match(/<path /g)?.length ?? 0;

describe("grid rendering", () => {
  it("draws one outline per cell and leaves switched-off cells out", () => {
    expect(cellCount(draw({}))).toBe(6);
    expect(cellCount(draw({ cells: { "1,0": { off: true } } }))).toBe(5);
  });

  it("prints coordinates in the chosen format", () => {
    expect(draw({ labels: "a1" })).toContain(">C2</text>");
    expect(draw({ labels: "colrow" })).toContain(">0302</text>");
    expect(draw({})).not.toContain("<text");
  });

  it("draws a hexagon-shaped map from the cells inside the hexagon only", () => {
    expect(cellCount(draw({ cols: 5, rows: 5, shape: "hexagon" }))).toBe(19);
  });

  it("fills cells with their terrain and draws its icon", () => {
    const svg = draw({ cells: { "0,0": { terrain: "forest" }, "1,0": { terrain: "water" } } });
    expect(svg).toContain('fill="#86b06f"');
    expect(svg).toContain('fill="#8dbbd8"');
    expect(svg.match(/<image /g)).toHaveLength(1);
    expect(svg).toContain('href="data:asset-tree"');
  });

  it("ignores unknown terrains and paints masks in one colour without icons", () => {
    expect(draw({ cells: { "0,0": { terrain: "lava" } } })).not.toMatch(/<path d="[^"]*" fill=/);
    const mask = draw({ cells: { "0,0": { terrain: "forest" } } }, "black");
    expect(mask).toContain('fill="#000"');
    expect(mask).not.toContain("<image");
  });

  it("prints a cell's own name", () => {
    expect(draw({ cells: { "2,1": { label: "Castle" } } })).toContain(">Castle</text>");
  });

  it("takes terrains and names from the linked table", () => {
    const svg = draw({ cellsTable: "map", cells: { "0,0": { terrain: "forest" } } });
    expect(svg).toContain('fill="#8dbbd8"');
    expect(svg).not.toContain('fill="#86b06f"');
    expect(svg).toContain(">Lake</text>");
  });
});
