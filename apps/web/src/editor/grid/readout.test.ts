import { describe, expect, it } from "vitest";
import { createNode, type GridNode } from "@ttb/core";
import { cellName, cellReadout } from "./readout";

const grid = (init: Record<string, unknown>) =>
  createNode({ type: "grid", cols: 4, rows: 4, cell: 10, ...init }) as GridNode;
const forest = [{ id: "forest", name: "Forest", fill: "#86b06f" }];

describe("cell readout", () => {
  it("names a hex cell with its axial coordinate, terrain and label", () => {
    const g = grid({ kind: "hex", cells: { "1,2": { terrain: "forest", label: "Castle" } } });
    const hit = { grid: g, cell: { col: 1, row: 2 } };
    expect(cellReadout(hit, forest, "No cell")).toBe("0203 · q 0, r 2 · Forest · Castle");
  });

  it("follows the grid's label format and marks removed cells", () => {
    const g = grid({ kind: "square", labels: "a1", cells: { "2,0": { off: true } } });
    const hit = { grid: g, cell: { col: 2, row: 0 } };
    expect(cellName(hit)).toBe("C1");
    expect(cellReadout(hit, forest, "No cell")).toBe("C1 · No cell");
  });
});
