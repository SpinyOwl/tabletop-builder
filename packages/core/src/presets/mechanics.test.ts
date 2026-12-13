import { describe, expect, it } from "vitest";
import { createTemplate, createNode } from "../model/factory";
import { mechanicsIssues } from "../mechanics/issues";
import { addPly } from "../ply/edit";
import { plyIssues } from "../ply/issues";
import { plyOf, plyStack } from "../ply/stack";
import { dialPreset, sliderPreset } from "./mechanics";

function place(nodes: ReturnType<typeof dialPreset>["nodes"]) {
  const c = createTemplate("card", { width: 63, height: 88 });
  c.face.children.push(createNode({ type: "rect", name: "Art", w: 63, h: 88 }), ...nodes);
  return c;
}

const names = (c: ReturnType<typeof place>) => plyStack(c).map((l) => l.ply.name);

describe("mechanics presets", () => {
  it("rigs a dial on its own layer under the card, with a backing and a window", () => {
    const preset = dialPreset({ x: 5, y: 5 });
    const c = place(preset.nodes);
    preset.rig(c, { name: "Dial", plies: { base: "Card", backing: "Back sheet" } });
    const [dial, hole, cover] = preset.nodes;
    expect(c.parts).toMatchObject([{ name: "Dial", nodes: [dial!.id] }]);
    expect(c.joints).toMatchObject([{ type: "rotate", pivot: { x: 30, y: 30 }, steps: 12 }]);
    expect(names(c)).toEqual(["Back sheet", "Dial", "Card"]);
    expect(plyOf(c, dial!.id)?.name).toBe("Dial");
    expect(hole).toMatchObject({ type: "hole" });
    expect(plyOf(c, hole!.id)?.name).toBe("Card");
    expect(cover!.mask).toBeUndefined();
    expect(plyStack(c)[0]!.group.children[0]).toMatchObject({
      type: "path",
      outline: { offset: 3 },
    });
    expect(mechanicsIssues(c)).toEqual([]);
    expect(plyIssues(c)).toEqual([]);
  });

  it("rigs a slider moving left one cell per step", () => {
    const preset = sliderPreset({ x: 5, y: 5 });
    const c = place(preset.nodes);
    preset.rig(c, { name: "Slider" });
    expect(c.joints).toMatchObject([
      { type: "slide", from: { x: 0, y: 0 }, to: { x: -30, y: 0 }, steps: 5 },
    ]);
    expect(names(c)).toEqual(["Backing", "Slider", "Base"]);
    expect(mechanicsIssues(c)).toEqual([]);
  });

  it("adds no backing when a layer is already under the new one", () => {
    const c = createTemplate("card", { width: 63, height: 88 });
    addPly(c, { name: "Bottom" });
    const top = addPly(c, { name: "Top" });
    const preset = sliderPreset({ x: 5, y: 5 });
    plyStack(c)
      .find((l) => l.ply.id === top)!
      .group.children.push(...preset.nodes);
    preset.rig(c, { name: "Slider" });
    expect(names(c)).toEqual(["Base", "Bottom", "Slider", "Top"]);
  });
});
