import { describe, expect, it } from "vitest";
import { createComponent, createNode } from "../model/factory";
import { mechanicsIssues } from "../mechanics/issues";
import { dialPreset, sliderPreset, windowPreset } from "./mechanics";

function place(nodes: ReturnType<typeof dialPreset>["nodes"]) {
  const c = createComponent("card", { width: 63, height: 88 });
  c.face.children.push(...nodes);
  return c;
}

describe("mechanics presets", () => {
  it("rigs a dial: a part with a 12-step joint at the disc centre, a cover with a window", () => {
    const preset = dialPreset({ x: 5, y: 5 });
    const c = place(preset.nodes);
    preset.rig(c, { name: "Dial" });
    const [dial, hole, cover] = preset.nodes;
    expect(c.parts).toMatchObject([{ name: "Dial", nodes: [dial!.id] }]);
    expect(c.joints).toMatchObject([{ type: "rotate", pivot: { x: 30, y: 30 }, steps: 12 }]);
    expect(cover).toMatchObject({ mask: hole!.id, maskMode: "subtract" });
    expect(mechanicsIssues(c)).toEqual([]);
  });

  it("rigs a slider moving left one cell per step", () => {
    const preset = sliderPreset({ x: 5, y: 5 });
    const c = place(preset.nodes);
    preset.rig(c, { name: "Slider" });
    expect(c.joints).toMatchObject([
      { type: "slide", from: { x: 0, y: 0 }, to: { x: -30, y: 0 }, steps: 5 },
    ]);
    expect(mechanicsIssues(c)).toEqual([]);
  });

  it("cuts a window into a top-level target only", () => {
    const back = createNode({ type: "rect", name: "Back", w: 63, h: 88 });
    const preset = windowPreset({ x: 5, y: 5 });
    const c = place([back, ...preset.nodes]);
    preset.rig(c, { name: "", target: back.id });
    expect(back).toMatchObject({ mask: preset.nodes[0]!.id, maskMode: "subtract" });

    const loose = windowPreset({ x: 5, y: 5 });
    const c2 = place(loose.nodes);
    loose.rig(c2, { name: "", target: "missing" });
    expect(c2.face.children.some((n) => n.mask)).toBe(false);
  });
});
