import { describe, expect, it } from "vitest";
import { createProject } from "@ttb/core";
import { toSvgString } from "@ttb/render-svg";
import { cutFiles } from "./cutFiles";
import { cutSheetSvg } from "./cutSvg";
import { imposeSheets } from "./imposition";
import { translate } from "./matrix";
import { withParts } from "./parts";
import { planExport } from "./plan";

const decoder = new TextDecoder();

function heroSheets(paper = { width: 210, height: 297 }) {
  const project = createProject("Heroes", "dial");
  const set = planExport(
    project,
    { kind: "project" },
    { locales: [], fileNamePattern: "{{Name}}" },
    "2026-12-10",
  ).sets[0]!;
  const { cards } = withParts(set);
  const sizes = cards.map((c) => ({ width: c.component.width, height: c.component.height }));
  const settings = { paper, orientation: "portrait" as const, margin: 5, gap: 0, bleed: 3 };
  return { cards, sheets: imposeSheets(sizes, settings).sheets };
}

describe("cut sheet SVG", () => {
  it("draws cuts red and scores blue dashed, a group per kind, at paper size", () => {
    const svg = toSvgString(
      cutSheetSvg(
        [
          { kind: "cut", d: "M0 0H5", matrix: translate(1, 2) },
          { kind: "score", d: "M0 0V5", matrix: translate(0, 0) },
        ],
        { width: 100, height: 50 },
      ),
    );
    expect(svg).toContain('width="100mm" height="50mm" viewBox="0 0 100 50"');
    expect(svg).toContain(
      '<g id="cut" fill="none" stroke-width="0.088" stroke="#e4002b"><path d="M0 0H5" transform="matrix(1 0 0 1 1 2)"/></g>',
    );
    expect(svg).toContain(
      '<g id="score" fill="none" stroke-width="0.088" stroke="#0057b8" stroke-dasharray="2 1">',
    );
  });

  it("leaves out a kind with no lines", () => {
    const svg = toSvgString(cutSheetSvg([], { width: 10, height: 10 }));
    expect(svg).not.toContain("<g");
  });
});

describe("cut files", () => {
  it("writes an SVG and a DXF per sheet, numbered when there are several", () => {
    const { cards, sheets } = heroSheets();
    expect(sheets.length).toBeGreaterThan(1);
    const files = cutFiles(sheets, cards, "fr/Heroes");
    expect(files.map((f) => f.path).slice(0, 4)).toEqual([
      "fr/Heroes-01.cut.svg",
      "fr/Heroes-01.cut.dxf",
      "fr/Heroes-02.cut.svg",
      "fr/Heroes-02.cut.dxf",
    ]);
    const svg = decoder.decode(files[0]!.bytes);
    expect(svg.match(/<path /g)!.length).toBeGreaterThan(sheets[0]!.placements.length);
    expect(decoder.decode(files[1]!.bytes)).toContain("AC1009");
  });

  it("names a single sheet's files after the path alone", () => {
    const { cards, sheets } = heroSheets({ width: 500, height: 500 });
    expect(cutFiles(sheets.slice(0, 1), cards, "Heroes").map((f) => f.path)).toEqual([
      "Heroes.cut.svg",
      "Heroes.cut.dxf",
    ]);
  });
});
