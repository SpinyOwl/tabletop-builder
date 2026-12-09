import { describe, expect, it } from "vitest";
import { effectiveDpi, mmToPt, mmToPx, ptToMm, pxToMm } from "./units";
import { CARD_SIZES, findPreset } from "./presets/sizes";

describe("units", () => {
  it("converts an inch both ways", () => {
    expect(mmToPt(25.4)).toBe(72);
    expect(ptToMm(72)).toBe(25.4);
    expect(mmToPx(25.4)).toBe(300);
    expect(pxToMm(600, 600)).toBe(25.4);
  });

  it("computes effective DPI of an image", () => {
    expect(effectiveDpi(744, 63)).toBeCloseTo(300, 0);
    expect(effectiveDpi(100, 0)).toBe(0);
  });
});

describe("presets", () => {
  it("finds poker size", () => {
    expect(findPreset(CARD_SIZES, "poker")).toMatchObject({ width: 63, height: 88 });
  });
});
