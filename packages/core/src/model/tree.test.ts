import { describe, expect, it } from "vitest";
import { createGroup, createNode } from "./factory";
import {
  cloneWithNewIds,
  collectIds,
  findNode,
  findParent,
  nextNumberedName,
  removeNode,
  reorderNode,
} from "./tree";

function sample() {
  const a = createNode({ type: "rect", w: 1, h: 1, name: "a" });
  const b = createNode({ type: "rect", w: 1, h: 1, name: "b" });
  const inner = createNode({ type: "ellipse", w: 1, h: 1, name: "inner" });
  const g = createGroup([inner], "g");
  const root = createGroup([a, b, g], "root");
  return { root, a, b, g, inner };
}

describe("tree", () => {
  it("finds nodes and parents at any depth", () => {
    const { root, g, inner } = sample();
    expect(findNode(root, inner.id)?.name).toBe("inner");
    expect(findParent(root, inner.id)).toMatchObject({ parent: { id: g.id }, index: 0 });
  });

  it("removes and reorders", () => {
    const { root, a, b } = sample();
    expect(reorderNode(root, a.id, 1)).toBe(true);
    expect(root.children.map((c) => c.name)).toEqual(["b", "a", "g"]);
    expect(reorderNode(root, b.id, -1)).toBe(false);
    removeNode(root, a.id);
    expect(root.children.map((c) => c.name)).toEqual(["b", "g"]);
  });

  it("clones with fresh ids and remapped masks", () => {
    const { g, inner } = sample();
    g.mask = inner.id;
    let i = 0;
    const copy = cloneWithNewIds(g, () => `x${i++}`);
    expect(collectIds(copy)).toEqual(["x0", "x1"]);
    expect(copy.mask).toBe("x1");
    expect(g.id).not.toBe("x0");
  });

  it("numbers duplicates", () => {
    expect(nextNumberedName("Slot 1", new Set())).toBe("Slot 2");
    expect(nextNumberedName("Hex", new Set(["Hex 2"]))).toBe("Hex 3");
    expect(nextNumberedName("Card 09", new Set())).toBe("Card 10");
    expect(nextNumberedName("Pip01", new Set())).toBe("Pip 02");
  });
});
