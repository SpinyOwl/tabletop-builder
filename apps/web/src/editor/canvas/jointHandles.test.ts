import { describe, expect, it } from "vitest";
import { JointSchema, type RotateJoint } from "@ttb/core";
import {
  dialTicks,
  dragHandle,
  jointHandles,
  slideTicks,
  stopsArc,
  tickRadius,
} from "./jointHandles";

const part = { x: 10, y: 10, w: 20, h: 20 };
const dial = (extra: object = {}) =>
  JointSchema.parse({
    type: "rotate",
    id: "j",
    part: "p",
    pivot: { x: 20, y: 20 },
    steps: 4,
    ...extra,
  }) as RotateJoint;
const slide = JointSchema.parse({
  type: "slide",
  id: "j",
  part: "p",
  from: { x: 0, y: 0 },
  to: { x: -30, y: 0 },
  steps: 3,
});

describe("joint handles", () => {
  it("puts a dial's handle on its pivot and slide ends around the part centre", () => {
    expect(jointHandles(dial(), part)).toEqual([{ key: "pivot", at: { x: 20, y: 20 } }]);
    expect(jointHandles(slide, part)).toEqual([
      { key: "from", at: { x: 20, y: 20 } },
      { key: "to", at: { x: -10, y: 20 } },
    ]);
  });

  it("snaps a dragged pivot to the part centre, else to a 0.5 mm grid", () => {
    expect(dragHandle("pivot", { x: 21, y: 19.5 }, part, 0.2)).toEqual({ pivot: { x: 20, y: 20 } });
    expect(dragHandle("pivot", { x: 26.2, y: 13.9 }, part, 0.2)).toEqual({
      pivot: { x: 26, y: 14 },
    });
    expect(dragHandle("to", { x: 0.1, y: 25.3 }, part, 0.2)).toEqual({ to: { x: -20, y: 5.5 } });
  });

  it("draws a tick per step outside the part, counter-clockwise from the top", () => {
    const j = dial();
    const r = tickRadius(j, part);
    expect(r).toBeCloseTo(Math.hypot(10, 10) + 2);
    const ticks = dialTicks(j, 10);
    expect(ticks.match(/M/g)).toHaveLength(5);
    expect(ticks.startsWith("M20 10L20 8")).toBe(true);
    // Step 1 = 90° counter-clockwise: the part's top points left.
    expect(ticks).toContain("M10 20L8 20");
    expect(dialTicks(dial({ steps: undefined }), 10)).toBe("");
  });

  it("draws the stops arc only for a dial with stops", () => {
    expect(stopsArc(dial(), 10)).toBe("");
    expect(stopsArc(dial({ min: 0, max: 90 }), 10)).toBe("M20 10A10 10 0 0 0 10 20");
  });

  it("draws slide ticks across the track", () => {
    const ticks = slideTicks({ x: 0, y: 0 }, { x: 30, y: 0 }, 3);
    expect(ticks).toBe("M0 -1L0 1M10 -1L10 1M20 -1L20 1M30 -1L30 1");
  });
});
