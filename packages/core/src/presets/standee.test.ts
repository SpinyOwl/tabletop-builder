import { describe, expect, it } from "vitest";
import { nodeBounds } from "../geometry";
import type { Node } from "../model/node";
import { findComponentPreset } from "./components";

const standee = () => findComponentPreset("standee")!.build();
const named = (name: string) => standee().face.children.find((n) => n.name === name)!;

describe("standee preset", () => {
  it("is one flat token: two base tabs and two figure sides", () => {
    const c = standee();
    expect([c.kind, c.width, c.height]).toEqual(["token", 25, 126]);
    expect(c.back).toBeUndefined();
  });

  it("folds at the top of the figure and at both tabs", () => {
    const folds = standee().face.children.filter(
      (n): n is Extract<Node, { type: "dieline" }> => n.type === "dieline",
    );
    expect(folds.map((f) => [f.kind, f.d])).toEqual([
      ["fold", "M0 18H25"],
      ["fold", "M0 63H25"],
      ["fold", "M0 108H25"],
    ]);
  });

  it("turns the back and the top tab so they read upright once folded", () => {
    expect(named("Back").transform.rotate).toBe(180);
    expect(named("Top base").transform.rotate).toBe(180);
    expect(named("Front").transform.rotate).toBe(0);
  });

  it("keeps each turned strip in its own band of the piece", () => {
    const band = (name: string) =>
      Object.values(nodeBounds(named(name))).map((v) => Math.round(v) + 0);
    expect(band("Back")).toEqual([0, 18, 25, 45]);
    expect(band("Front")).toEqual([0, 63, 25, 45]);
  });

  it("binds the name on both sides", () => {
    for (const side of ["Front", "Back"]) {
      const group = named(side) as Extract<Node, { type: "group" }>;
      const label = group.children.find((n) => n.type === "text");
      expect(JSON.stringify(label)).toContain('{"t":"field","name":"Name"}');
    }
  });
});
