import { describe, expect, it } from "vitest";
import { toSvgString } from "@ttb/render-svg";
import { calibrationSheet } from "./calibration";

const settings = (offsetX = 0) => ({
  paper: { width: 210, height: 297 },
  orientation: "portrait" as const,
  duplex: { enabled: true, flip: "long" as const, offsetX, offsetY: 0 },
});

describe("calibrationSheet", () => {
  it("puts crosses on the front and labelled rulers on the back", () => {
    const sheet = calibrationSheet(settings());
    expect(sheet.paper).toEqual({ width: 210, height: 297 });
    expect(toSvgString(sheet.front).match(/<line/g)).toHaveLength(10);
    expect(toSvgString(sheet.back)).toContain(">-4</text>");
  });

  it("mirrors the corner rulers and moves them by the offset", () => {
    const back = toSvgString(calibrationSheet(settings(1)).back);
    // The left-top front cross (30, 30) lands at 210 - 30 + 1 on the back.
    expect(back).toContain('x1="181" y1="37"');
  });
});
