import { describe, expect, it } from "vitest";
import { createComponent, createGroup, createNode, createProject } from "@ttb/core";
import { createContext, toSvgString } from "@ttb/render-svg";
import { atlasFiles, cardImageFiles, gridSvg, ttsFiles, type TextFile } from "./digital";
import type { ExportCard, ExportSet } from "./plan";

const rect = (fill: string) => createNode({ type: "rect", w: 10, h: 10, style: { fill } });
const face = createComponent("card", { face: createGroup([rect("#f00")]) });
const back = createComponent("card", { face: createGroup([rect("#00f")]) });
const scope = {
  project: createProject("p"),
  index: 1,
  copy: 1,
  total: 1,
  date: "",
  req: { locale: "en", fallback: "en" },
};
const card = (name: string): ExportCard => ({
  component: face,
  scope,
  back: { component: back, side: "face" },
  name,
});
const set = (n: number): ExportSet => ({
  locale: "en",
  cards: Array.from({ length: n }, (_, i) => card(`c${i + 1}`)),
});
const base = createContext({ target: "digital" });

describe("gridSvg", () => {
  it("places arts cell by cell in reading order", () => {
    const art = { tag: "svg", attrs: {}, children: [] };
    const svg = toSvgString(gridSvg([art, undefined, art], { width: 10, height: 20 }, 2, 2));
    expect(svg).toContain('viewBox="0 0 20 40"');
    expect(svg).toContain('x="0" y="0" width="10" height="20"');
    expect(svg).toContain('x="0" y="20"');
  });
});

describe("digital files", () => {
  it("draws one PNG per card at the DPI, without bleed", () => {
    const [file] = cardImageFiles(set(1), base, 254, "en/");
    expect(file!.path).toBe("en/c1.png");
    expect(file!.px).toEqual({
      width: Math.round(face.width * 10),
      height: Math.round(face.height * 10),
    });
    expect(toSvgString(file!.svg)).toContain('viewBox="0 0');
  });

  it("makes TTS sheets and one back image", () => {
    const files = ttsFiles(set(70), base, 100, "deck");
    expect(files.map((f) => f.path)).toEqual(["deck 1.png", "deck 2.png", "deck back.png"]);
    expect(toSvgString(files[2]!.svg)).toContain("#00f");
  });

  it("makes an atlas image and its JSON", () => {
    const [image, json] = atlasFiles(set(3), base, 100, "en/deck");
    expect(image!.path).toBe("en/deck.png");
    const parsed = JSON.parse((json as TextFile).text) as { meta: { image: string } };
    expect(parsed.meta.image).toBe("deck.png");
  });

  it("writes nothing for an empty set", () => {
    expect(ttsFiles(set(0), base, 100, "d")).toEqual([]);
    expect(atlasFiles(set(0), base, 100, "d")).toEqual([]);
  });
});
