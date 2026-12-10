import { describe, expect, it } from "vitest";
import { h, toSvgString } from "@ttb/render-svg";
import { imposeSheets } from "./imposition";
import { wrapWords } from "./boardAssembly";
import { sheetSvg } from "./sheetSvg";

const a4 = {
  paper: { width: 210, height: 297 },
  orientation: "portrait" as const,
  margin: 5,
  gap: 0,
  bleed: 3,
};
const board = { width: 500, height: 500 };
const art = h("svg", {}, h("rect", { id: "art", width: 500, height: 500 }));

describe("assembly page", () => {
  it("scales the whole board into the page above its steps", () => {
    const sheet = imposeSheets([board], a4).sheets[0]!;
    expect(sheet.assembly!.tiles).toHaveLength(6);
    expect(sheet.assembly!.scale).toBeCloseTo(170 / 506, 5);
    const svg = toSvgString(
      sheetSvg(sheet, [art], {
        cropMarks: true,
        assemblyText: { title: "Board · assembly", steps: ["Cut", "Glue"] },
      }),
    );
    expect(svg).toContain("scale(0.336)");
    expect(svg).toContain(">Board · assembly</text>");
    expect(svg).toContain(">1. Cut</text>");
    expect(svg).toContain(">B3</text>");
    expect(svg).not.toContain("<line");
  });

  it("is left out when the profile asks for none", () => {
    const tiling = {
      join: "overlap" as const,
      overlap: 10,
      marks: true,
      assembly: false,
      rotate: false,
      fullPage: false,
    };
    expect(imposeSheets([board], { ...a4, tiling }).sheets[0]!.assembly).toBeUndefined();
  });
});

describe("tile marks", () => {
  const tiles = imposeSheets([board], a4).sheets.slice(1);

  it("hatches the glue strips and names the tile laid over each", () => {
    const svg = toSvgString(sheetSvg(tiles[0]!, [art], { cropMarks: false, idPrefix: "p1_" }));
    expect(svg).toContain('<pattern id="p1_glue"');
    expect(svg).toContain(">A2 →</text>");
    expect(svg).toContain(">B1 ↓</text>");
    expect(svg).toContain(">A1</text>");
  });

  it("puts no glue on the last tile", () => {
    const svg = toSvgString(sheetSvg(tiles[5]!, [art], { cropMarks: false }));
    expect(svg).not.toContain("→");
    expect(svg).toContain(">B3</text>");
  });

  it("draws nothing extra when marks are off", () => {
    const tiling = {
      join: "overlap" as const,
      overlap: 10,
      marks: false,
      assembly: false,
      rotate: false,
      fullPage: false,
    };
    const sheet = imposeSheets([board], { ...a4, tiling }).sheets[0]!;
    expect(toSvgString(sheetSvg(sheet, [art], { cropMarks: false }))).not.toContain("tile-marks");
  });
});

describe("wrapWords", () => {
  it("breaks long steps at spaces within the line length", () => {
    expect(wrapWords("aa bb cc dd", 5)).toEqual(["aa bb", "cc dd"]);
    expect(wrapWords("longword x", 3)).toEqual(["longword", "x"]);
  });
});
