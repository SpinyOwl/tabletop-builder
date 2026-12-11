import { describe, expect, it } from "vitest";
import { createNode, type GridNode } from "@ttb/core";
import { OFF, missingDefaults, terrainCounts } from "./terrains";

describe("terrain palette", () => {
  it("counts painted and switched-off cells inside the grid only", () => {
    const node = createNode({
      type: "grid",
      kind: "square",
      cell: 10,
      cols: 2,
      rows: 2,
      cells: {
        "0,0": { terrain: "forest" },
        "1,0": { terrain: "forest" },
        "0,1": { off: true, terrain: "forest" },
        "5,5": { terrain: "water" },
      },
    }) as GridNode;
    expect(Object.fromEntries(terrainCounts(node))).toEqual({ forest: 2, [OFF]: 1 });
  });

  it("adds only the standard terrains the project lacks", () => {
    const added = missingDefaults([{ id: "forest", name: "Wood", fill: "#000" }], (id) => id);
    expect(added.map((t) => t.id)).toEqual(["meadow", "hills", "mountains", "water", "swamp"]);
    expect(added[0]).toMatchObject({ name: "meadow", fill: "#cfe0a8" });
  });
});
