import { describe, expect, it } from "vitest";
import { JointSchema } from "@ttb/core";
import {
  jointAt,
  loadPlayValues,
  playKey,
  savePlayValues,
  startPlayValues,
  stepJoint,
} from "./playState";

const dial = JointSchema.parse({
  type: "rotate",
  id: "j1",
  part: "p1",
  pivot: { x: 0, y: 0 },
  steps: 12,
  start: 3,
});
const slide = JointSchema.parse({
  type: "slide",
  id: "j2",
  part: "p2",
  from: { x: 0, y: 0 },
  to: { x: 30, y: 0 },
  steps: 5,
});

function memory() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

describe("play state", () => {
  it("keys state by project, component and row", () => {
    expect(playKey("p", "c", "r")).toBe("ttb.play.p.c.r");
    expect(playKey("p", "c")).toBe("ttb.play.p.c.template");
  });

  it("loads saved values in range and starts the rest", () => {
    const s = memory();
    const start = startPlayValues([dial, slide]);
    expect(start).toEqual({ j1: 3, j2: 0 });
    savePlayValues(s, "k", { j1: 14, gone: 1 });
    expect(loadPlayValues(s, "k", [dial, slide], start)).toEqual({ j1: 2, j2: 0 });
    s.data.set("k", "{oops");
    expect(loadPlayValues(s, "k", [dial], start)).toEqual({ j1: 3 });
    savePlayValues(s, "k", undefined);
    expect(s.data.has("k")).toBe(false);
  });

  it("steps a dial around and clamps a slide", () => {
    expect(stepJoint(dial, 11, 1)).toBe(0);
    expect(stepJoint(dial, 0, -1)).toBe(11);
    expect(stepJoint(slide, 5, 1)).toBe(5);
    expect(stepJoint(slide, 2.4, 1)).toBe(3);
  });

  it("finds the joint of the part under the pointer", () => {
    const parts = [
      { id: "p1", nodes: ["disc"] },
      { id: "p2", nodes: ["strip"] },
    ];
    expect(jointAt(parts, [dial, slide], ["label", "disc", "face"])).toBe(dial);
    expect(jointAt(parts, [dial, slide], ["frame"])).toBeUndefined();
  });
});
