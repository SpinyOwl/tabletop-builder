import { describe, expect, it } from "vitest";
import { createComponent, createGroup, createNode } from "../model/factory";
import {
  clearJoint,
  defaultJoint,
  isWholePart,
  makePart,
  partOf,
  removePart,
  setJointType,
  updateJoint,
  updatePart,
} from "./edit";

function card() {
  const disc = createNode({
    type: "ellipse",
    id: "disc",
    w: 40,
    h: 40,
    transform: { x: 10, y: 80, rotate: 0, scaleX: 1, scaleY: 1 },
  });
  const strip = createNode({ type: "rect", id: "strip", w: 30, h: 8 });
  return createComponent("character", {
    width: 100,
    height: 140,
    face: createGroup([disc, strip]),
  });
}

describe("part commands", () => {
  it("makes a part with a 12-step dial pivoting at its centre", () => {
    const c = card();
    const id = makePart(c, ["disc"], "Dial");
    expect(c.parts).toMatchObject([
      { id, name: "Dial", nodes: ["disc"], outline: "auto", separate: true },
    ]);
    expect(c.joints).toMatchObject([
      { type: "rotate", part: id, pivot: { x: 30, y: 100 }, steps: 12, fastener: { kind: "brad" } },
    ]);
    expect(partOf(c, "disc")?.id).toBe(id);
    expect(isWholePart(c.parts[0]!, ["disc"])).toBe(true);
    expect(isWholePart(c.parts[0]!, ["disc", "strip"])).toBe(false);
  });

  it("moves nodes out of their old part, dropping it when empty", () => {
    const c = card();
    const first = makePart(c, ["disc"], "A");
    removePart(c, first);
    expect(c.parts).toEqual([]);
    expect(c.joints).toEqual([]);
    makePart(c, ["strip"], "B");
    const second = makePart(c, ["strip", "disc"], "C");
    expect(c.parts.map((p) => p.nodes)).toEqual([["strip", "disc"]]);
    expect(c.joints.map((j) => j.part)).toEqual([second]);
    expect(partOf(c, "strip")?.id).toBe(second);
  });

  it("renames and changes a part", () => {
    const c = card();
    const id = makePart(c, ["disc"], "A");
    updatePart(c, id, { name: "Health", separate: false, outline: "disc" });
    expect(c.parts[0]).toMatchObject({ name: "Health", separate: false, outline: "disc" });
  });
});

describe("joint commands", () => {
  it("switches between rotate and slide, keeping the start value", () => {
    const c = card();
    const id = makePart(c, ["disc"], "A");
    updateJoint(c, id, { start: "{{Health}}", min: 0, max: 90 });
    expect(c.joints[0]).toMatchObject({ start: "{{Health}}", min: 0, max: 90 });
    updateJoint(c, id, { min: undefined, max: undefined });
    expect(c.joints[0]).not.toHaveProperty("min");
    setJointType(c, id, "slide");
    expect(c.joints).toMatchObject([
      { type: "slide", part: id, to: { x: -30, y: 0 }, steps: 5, start: "{{Health}}" },
    ]);
    setJointType(c, id, "rotate");
    expect(c.joints[0]).toMatchObject({ type: "rotate", pivot: { x: 30, y: 100 } });
    clearJoint(c, id);
    expect(c.joints).toEqual([]);
    setJointType(c, id, "slide");
    expect(c.joints).toHaveLength(1);
  });

  it("builds default joints", () => {
    expect(defaultJoint("p", "rotate", { x: 1, y: 2 })).toMatchObject({
      pivot: { x: 1, y: 2 },
      steps: 12,
    });
  });
});
