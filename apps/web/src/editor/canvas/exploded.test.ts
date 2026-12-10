import { describe, expect, it } from "vitest";
import { createComponent, dialPreset, makePart, sliderPreset } from "@ttb/core";
import { EXPLODED_GAP_MM, explodedSlots } from "./exploded";

describe("exploded slots", () => {
  it("lays separate parts in a row under the card, skipping printed-on ones", () => {
    const c = createComponent("card", { width: 63, height: 88 });
    const dial = dialPreset({ x: 5, y: 5 });
    const slider = sliderPreset({ x: 5, y: 60 });
    c.face.children.push(...dial.nodes, ...slider.nodes);
    dial.rig(c, { name: "Dial" });
    slider.rig(c, { name: "Slider" });
    const marker = makePart(c, [slider.nodes[1]!.id], "Marker");
    c.parts.find((p) => p.id === marker)!.separate = false;

    const slots = explodedSlots(c);
    expect(slots.map((s) => s.part.name)).toEqual(["Dial", "Slider"]);
    const y = 88 + c.bleed + EXPLODED_GAP_MM;
    expect(slots[0]!.at).toEqual({ x: 0, y });
    expect(slots[1]!.at).toEqual({ x: slots[0]!.bounds.w + EXPLODED_GAP_MM, y });
    expect(slots[0]!.bounds.w).toBe(44);
  });
});
