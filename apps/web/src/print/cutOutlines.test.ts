import { describe, expect, it } from "vitest";
import { createComponent } from "@ttb/core";
import { imposeSheets, type ExportCard } from "@ttb/export";
import { num, toSvgString } from "@ttb/render-svg";
import { cutOutlines } from "./cutOutlines";

const settings = {
  paper: { width: 210, height: 297 },
  orientation: "portrait" as const,
  margin: 5,
  gap: 0,
  bleed: 3,
};

function cardsOf(shape: ExportCard["component"]["shape"], n: number): ExportCard[] {
  const component = { ...createComponent("token", { width: 25, height: 25 }), shape };
  return Array.from({ length: n }, () => ({
    component,
    scope: {} as ExportCard["scope"],
    name: "t",
  }));
}

describe("cutOutlines", () => {
  it("draws one cut path per shaped piece, moved to its place", () => {
    const cards = cardsOf({ kind: "ellipse" }, 3);
    const { sheets } = imposeSheets(
      cards.map((c) => c.component),
      settings,
    );
    const svg = toSvgString(cutOutlines(sheets[0]!, cards)!);
    expect(svg.match(/<path/g)).toHaveLength(3);
    const { x, y } = sheets[0]!.placements[0]!;
    expect(svg).toContain(`translate(${num(x)} ${num(y)})`);
  });

  it("leaves rectangles to the crop marks", () => {
    const cards = cardsOf({ kind: "rect" }, 2);
    const { sheets } = imposeSheets(
      cards.map((c) => c.component),
      settings,
    );
    expect(cutOutlines(sheets[0]!, cards)).toBeUndefined();
  });
});
