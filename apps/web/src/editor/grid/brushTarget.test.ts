import { describe, expect, it } from "vitest";
import { createNode, type GridNode, type GroupNode } from "@ttb/core";
import { brushTarget } from "./brushTarget";

const square = (init: Record<string, unknown> = {}) =>
  createNode({ type: "grid", kind: "square", cols: 2, rows: 2, cell: 10, ...init }) as GridNode;
const rootOf = (...children: GridNode[]) =>
  createNode({ type: "group", children }) as unknown as GroupNode;

describe("brush target", () => {
  it("prefers the grid under the pointer", () => {
    const left = square();
    const right = square({ transform: { x: 50, y: 0 } });
    const root = rootOf(left, right);
    expect(brushTarget(root, [left.id], { x: 55, y: 5 })?.id).toBe(right.id);
  });

  it("falls back to the selected grid, then the only one", () => {
    const left = square();
    const right = square({ transform: { x: 50, y: 0 } });
    expect(brushTarget(rootOf(left, right), [right.id], null)?.id).toBe(right.id);
    expect(brushTarget(rootOf(left, right), [], { x: 30, y: 30 })).toBeUndefined();
    expect(brushTarget(rootOf(left), [], null)?.id).toBe(left.id);
  });

  it("leaves out hidden and locked grids", () => {
    const hidden = square({ visible: false });
    const locked = square({ locked: true });
    expect(brushTarget(rootOf(hidden, locked), [hidden.id, locked.id], null)).toBeUndefined();
  });
});
