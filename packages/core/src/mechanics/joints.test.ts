import { describe, expect, it } from "vitest";
import { JointSchema, type Joint } from "../model/component";
import {
  clampValue,
  jointPose,
  maxValue,
  poseTransform,
  snapValue,
  stepSize,
  valueFromDrag,
} from "./joints";

const dial = (extra: Record<string, unknown> = {}): Joint =>
  JointSchema.parse({
    type: "rotate",
    id: "j",
    part: "p",
    pivot: { x: 10, y: 10 },
    steps: 12,
    ...extra,
  });
const slider = (extra: Record<string, unknown> = {}): Joint =>
  JointSchema.parse({
    type: "slide",
    id: "s",
    part: "p",
    from: { x: 0, y: 0 },
    to: { x: -35, y: 0 },
    steps: 5,
    ...extra,
  });

describe("joint steps", () => {
  it("splits a full turn or the stops into steps", () => {
    expect(stepSize(dial())).toBe(30);
    expect(stepSize(dial({ min: 0, max: 90, steps: 3 }))).toBe(30);
    expect(stepSize(slider())).toBe(7);
  });

  it("counts free joints in degrees and millimetres", () => {
    expect(stepSize(dial({ steps: undefined }))).toBe(1);
    expect(stepSize(slider({ steps: undefined }))).toBe(1);
    expect(maxValue(slider({ steps: undefined }))).toBe(35);
  });

  it("wraps a free dial and clamps the rest", () => {
    expect(maxValue(dial())).toBeUndefined();
    expect(clampValue(dial(), 13)).toBe(1);
    expect(clampValue(dial(), -1)).toBe(11);
    expect(clampValue(dial({ min: 0, max: 90, steps: 3 }), 5)).toBe(3);
    expect(clampValue(slider(), -2)).toBe(0);
  });

  it("snaps to the nearest detent", () => {
    expect(snapValue(dial(), 2.6)).toBe(3);
    expect(snapValue(dial(), 11.7)).toBe(0);
    expect(snapValue(dial({ steps: undefined }), 2.6)).toBe(2.6);
  });
});

describe("jointPose", () => {
  it("turns a dial counter-clockwise around its pivot from its first stop", () => {
    expect(jointPose(dial(), 2)).toEqual({ type: "rotate", angle: -60, cx: 10, cy: 10 });
    expect(jointPose(dial({ min: -45, max: 45, steps: 3 }), 1)).toMatchObject({ angle: 15 });
  });

  it("moves a slider along its travel", () => {
    expect(jointPose(slider(), 2)).toEqual({ type: "translate", dx: -14, dy: 0 });
    expect(poseTransform(jointPose(slider(), 5))).toBe("translate(-35 0)");
  });
});

describe("valueFromDrag", () => {
  it("follows the angle around the pivot: a clockwise drag lowers the value", () => {
    expect(valueFromDrag(dial(), 0, { x: 10, y: 20 }, { x: 20, y: 10 })).toBeCloseTo(3);
    expect(valueFromDrag(dial(), 5, { x: 20, y: 10 }, { x: 10, y: 20 })).toBeCloseTo(2);
  });

  it("projects the pointer on the slide travel", () => {
    expect(valueFromDrag(slider(), 1, { x: 0, y: 0 }, { x: -14, y: 5 })).toBeCloseTo(3);
    expect(valueFromDrag(slider(), 1, { x: 0, y: 0 }, { x: 40, y: 0 })).toBe(0);
  });
});
