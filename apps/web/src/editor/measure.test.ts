import { describe, expect, it } from "vitest";
import { approximateMeasure } from "@ttb/render-svg";
import { canvasMeasure } from "./measure";

describe("canvasMeasure", () => {
  it("falls back to the approximate measure without a 2D canvas", () => {
    const font = { family: "Noto Sans", size: 4, weight: 400, italic: false };
    expect(canvasMeasure("Hello", font)).toBe(approximateMeasure("Hello", font));
  });
});
