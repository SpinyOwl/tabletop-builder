import { describe, expect, it } from "vitest";
import { createNode } from "@ttb/core";
import { createContext } from "./context";
import { toSvgString } from "./el";
import { renderGrid } from "./render-grid";
import { Defs } from "./state";

const draw = (init: Record<string, unknown>) => {
  const node = createNode({ type: "grid", kind: "hex", cols: 3, rows: 2, cell: 10, ...init });
  const s = {
    ctx: createContext(),
    defs: new Defs(),
    paint: "normal" as const,
    renderNode: () => null,
  };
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
});
