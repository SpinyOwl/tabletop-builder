import { describe, expect, it } from "vitest";
import { createComponent, createGroup, createNode } from "@ttb/core";
import { createContext, toSvgString } from "@ttb/render-svg";
import { flatCardArt, layerRuns, type Rasterizer } from "./flatArt";

const rect = (fill: string, shadow = false) =>
  createNode({
    type: "rect",
    w: 10,
    h: 10,
    style: { fill },
    effects: shadow ? [{ type: "shadow", dx: 1, dy: 1, blur: 1, color: "#000" }] : [],
  });

const fake: Rasterizer = async (svg) => `data:fake,${toSvgString(svg).includes("#0f0")}`;

describe("layerRuns", () => {
  it("groups neighbouring layers by whether they need pixels", () => {
    const [a, b, c, d] = [rect("#a00"), rect("#b00"), rect("#c00", true), rect("#d00")];
    expect(layerRuns(createGroup([a, b, c, d]), false)).toEqual([
      { raster: false, ids: [a.id, b.id] },
      { raster: true, ids: [c.id] },
      { raster: false, ids: [d.id] },
    ]);
  });

  it("finds effects deep inside groups", () => {
    const g = createGroup([createGroup([rect("#a00", true)])]);
    expect(layerRuns(g, false)[0]!.raster).toBe(true);
  });

  it("bakes everything when asked", () => {
    const g = createGroup([rect("#a00"), rect("#b00")]);
    expect(layerRuns(g, true)).toEqual([{ raster: true, ids: g.children.map((c) => c.id) }]);
  });
});

describe("flatCardArt", () => {
  const ctx = createContext({ target: "print" });

  it("keeps a side without effects as plain vector", async () => {
    const card = createComponent("card", { face: createGroup([rect("#f00")]) });
    const svg = toSvgString(await flatCardArt(card, "face", ctx, fake));
    expect(svg).toContain("#f00");
    expect(svg).not.toContain("<image");
  });

  it("turns only the layer with effects into an image", async () => {
    const card = createComponent("card", {
      face: createGroup([rect("#f00"), rect("#0f0", true), rect("#00f")]),
    });
    const svg = toSvgString(await flatCardArt(card, "face", ctx, fake));
    expect(svg).toContain('href="data:fake,true"');
    expect(svg).not.toContain("filter");
    expect(svg.indexOf("#f00")).toBeLessThan(svg.indexOf("<image"));
    expect(svg.indexOf("<image")).toBeLessThan(svg.indexOf("#00f"));
  });

  it("bakes the whole side in black-and-white", async () => {
    const card = createComponent("card", { face: createGroup([rect("#0f0")]) });
    const svg = toSvgString(await flatCardArt(card, "face", { ...ctx, variant: "bw" }, fake));
    expect(svg).toContain('href="data:fake,true"');
    expect(svg).not.toContain("#0f0");
  });
});
