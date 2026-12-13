import { describe, expect, it } from "vitest";
import {
  addPly,
  createGroup,
  createNode,
  createTemplate,
  moveToNewPly,
  plyStack,
  updatePly,
} from "@ttb/core";
import { createContext } from "./context";
import { toSvgString } from "./el";
import type { PlyMode } from "./plies";
import { renderSide } from "./render";

function sliderCard() {
  const top = createNode({ type: "rect", id: "top", w: 63, h: 88, style: { fill: "#f00" } });
  const strip = createNode({ type: "rect", id: "strip", w: 20, h: 120, style: { fill: "#0f0" } });
  const t = createTemplate("card", { face: createGroup([strip, top]) });
  const slider = moveToNewPly(t, ["strip"], { name: "Slider", side: "below" });
  updatePly(t, slider, {
    shape: {
      kind: "custom",
      mirror: "none",
      contours: [
        {
          points: [
            { x: 20, y: -10, type: "corner", radius: 0 },
            { x: 40, y: -10, type: "corner", radius: 0 },
            { x: 40, y: 100, type: "corner", radius: 0 },
            { x: 20, y: 100, type: "corner", radius: 0 },
          ],
        },
      ],
    },
  });
  return { t, slider, base: plyStack(t)[1]!.ply.id };
}

const draw = (t: ReturnType<typeof sliderCard>["t"], plies?: PlyMode) =>
  toSvgString(renderSide(t, "face", createContext({ plies })).content);

describe("layered rendering", () => {
  it("clips nothing for layers that use the template's outline", () => {
    const t = createTemplate("card", {
      face: createGroup([createNode({ type: "rect", id: "a", w: 5, h: 5 })]),
    });
    addPly(t, { name: "Top" });
    const svg = draw(t);
    expect(svg).not.toContain("clip-path");
    expect(svg).toContain('data-node-id="a"');
  });

  it("draws every layer bottom-up and clips one with its own outline", () => {
    const { t } = sliderCard();
    const svg = draw(t);
    expect(svg.indexOf('data-node-id="strip"')).toBeLessThan(svg.indexOf('data-node-id="top"'));
    expect(svg.match(/clip-path="url\(#ply_/g)).toHaveLength(1);
  });

  it("fades all but the active layer and hides switched-off ones", () => {
    const { t, slider, base } = sliderCard();
    const groups = plyStack(t).map((l) => l.group.id);
    const svg = draw(t, { kind: "stack", active: slider, fade: 0.3, hidden: [] });
    expect(svg).toMatch(new RegExp(`opacity="0.3" data-node-id="${groups[1]}"`));
    expect(svg).not.toMatch(new RegExp(`opacity="[^"]*" data-node-id="${groups[0]}"`));
    expect(draw(t, { kind: "stack", hidden: [base] })).not.toContain('data-node-id="top"');
  });

  it("draws one layer alone, its clip grown by the bleed", () => {
    const { t, slider } = sliderCard();
    const ctx = createContext({ plies: { kind: "only", ply: slider, bleed: 2 } });
    const side = renderSide(t, "face", ctx);
    const svg = toSvgString(side.content);
    expect(svg).toContain('data-node-id="strip"');
    expect(svg).not.toContain('data-node-id="top"');
    const clip = side.defs.map(toSvgString).find((d) => d.includes("clipPath"))!;
    expect(clip).toContain("L18 -12");
  });
});
