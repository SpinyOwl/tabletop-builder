import { describe, expect, it } from "vitest";
import { createComponent } from "@ttb/core";
import { ensureSide } from "../commands";
import { frameAt, framesSpan, sideFrames } from "./sides";

const card = (withBack: boolean) => {
  const c = createComponent("card", { width: 60, height: 90, bleed: 3 });
  if (withBack) ensureSide(c, "back");
  return c;
};

describe("side frames", () => {
  it("puts the back right of the face in the both view", () => {
    const c = card(true);
    expect(sideFrames(c, "both")).toEqual([
      { side: "face", x: 0 },
      { side: "back", x: 78 },
    ]);
    expect(framesSpan(c, sideFrames(c, "both"))).toBe(138);
  });

  it("shows only the face while there is no back", () => {
    expect(sideFrames(card(false), "both")).toEqual([{ side: "face", x: 0 }]);
  });

  it("shows one side at the origin in a single view", () => {
    expect(sideFrames(card(true), "back")).toEqual([{ side: "back", x: 0 }]);
  });

  it("finds the side under a point, bleed included", () => {
    const c = card(true);
    const frames = sideFrames(c, "both");
    expect(frameAt(c, frames, { x: 76, y: 10 })?.side).toBe("back");
    expect(frameAt(c, frames, { x: 70, y: 10 })).toBeUndefined();
    expect(frameAt(c, frames, { x: -2, y: -2 })?.side).toBe("face");
  });
});
