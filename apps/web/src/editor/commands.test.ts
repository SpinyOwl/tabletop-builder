import { describe, expect, it } from "vitest";
import { createComponent, createGroup, createNode } from "@ttb/core";
import { produce } from "immer";
import {
  ancestorOffset,
  deleteNodes,
  duplicateNodes,
  groupNodes,
  moveNodes,
  setNodeProp,
  topLevelOnly,
} from "./commands";

const T = (x: number, y: number) => ({ x, y, rotate: 0, scaleX: 1, scaleY: 1 });

function setup() {
  const a = createNode({ type: "rect", name: "Slot 1", w: 5, h: 5, transform: T(1, 1) });
  const b = createNode({ type: "ellipse", name: "b", w: 5, h: 5 });
  const inner = createNode({ type: "rect", name: "inner", w: 1, h: 1, transform: T(2, 2) });
  const g = createGroup([inner], "g");
  g.transform = T(10, 20);
  const c = createComponent("card", { face: createGroup([a, b, g]) });
  return { c, a, b, g, inner };
}

describe("editor commands", () => {
  it("duplicates with numbering and offset", () => {
    const { c, a } = setup();
    const next = produce(c, (d) => void duplicateNodes(d, "face", [a.id]));
    const names = next.face.children.map((n) => n.name);
    expect(names).toEqual(["Slot 1", "Slot 2", "b", "g"]);
    expect(next.face.children[1]!.transform).toMatchObject({ x: 3, y: 3 });
    expect(next.face.children[1]!.id).not.toBe(a.id);
  });

  it("moves only top-level selected nodes and skips locked", () => {
    const { c, g, inner, b } = setup();
    const next = produce(c, (d) => {
      d.face.children[1]!.locked = true;
      moveNodes(d, "face", [g.id, inner.id, b.id], 1, 2);
    });
    expect(next.face.children[2]!.transform).toMatchObject({ x: 11, y: 22 });
    expect((next.face.children[2] as typeof g).children[0]!.transform).toMatchObject({
      x: 2,
      y: 2,
    });
    expect(next.face.children[1]!.transform).toMatchObject({ x: 0, y: 0 });
    expect(topLevelOnly(c.face, [inner.id, g.id])).toEqual([g.id]);
  });

  it("deletes and clears dangling masks", () => {
    const { c, a, b } = setup();
    const next = produce(c, (d) => {
      d.face.children[0]!.mask = b.id;
      deleteNodes(d, "face", [b.id]);
    });
    expect(next.face.children.map((n) => n.id)).not.toContain(b.id);
    expect(next.face.children.find((n) => n.id === a.id)?.mask).toBeUndefined();
  });

  it("groups siblings in place", () => {
    const { c, a, b } = setup();
    const next = produce(c, (d) => void groupNodes(d, "face", [a.id, b.id]));
    expect(next.face.children.map((n) => n.name)).toEqual(["Group", "g"]);
  });

  it("bulk-sets a property", () => {
    const { c, a, b } = setup();
    const next = produce(c, (d) => setNodeProp(d, "face", [a.id, b.id], "style.fill", "#f00"));
    expect(next.face.children.slice(0, 2).map((n) => (n as typeof a).style.fill)).toEqual([
      "#f00",
      "#f00",
    ]);
  });

  it("computes ancestor offsets", () => {
    const { c, inner } = setup();
    expect(ancestorOffset(c.face, inner.id)).toEqual({ x: 10, y: 20 });
  });
});
