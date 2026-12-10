import { describe, expect, it } from "vitest";
import { createNode, type TrackNode } from "@ttb/core";
import { createContext } from "./context";
import { toSvgString } from "./el";
import { renderTrack } from "./render-track";
import { Defs, type Paint } from "./state";

const draw = (init: Partial<TrackNode>, paint: Paint = "normal") => {
  const node = createNode({ type: "track", w: 100, h: 60, size: 20, ...init }) as TrackNode;
  const s = { ctx: createContext(), defs: new Defs(), paint, renderNode: () => null };
  return toSvgString(renderTrack(node, s));
};

describe("track rendering", () => {
  it("draws a numbered square per space with every fifth highlighted", () => {
    const svg = draw({});
    expect(svg.match(/<rect /g)).toHaveLength(12);
    expect(svg.match(/fill="#c9a227"/g)).toHaveLength(3);
    expect(svg).toContain(">11</text>");
  });

  it("draws circles and hexes, and keeps labels upright when asked", () => {
    expect(draw({ shape: "circle" }).match(/<circle /g)).toHaveLength(12);
    expect(draw({ shape: "hex" }).match(/<polygon /g)).toHaveLength(12);
    expect(draw({})).not.toContain('<text transform="rotate(-90)"');
    expect(draw({ rotateLabels: false })).toContain('<text transform="rotate(-90)"');
  });

  it("paints masks in one colour", () => {
    const mask = draw({}, "black");
    expect(mask).not.toContain("#c9a227");
    expect(mask).not.toContain("#fffdf8");
  });
});
