import { describe, expect, it } from "vitest";
import { overflows } from "./overflow";

const run = (y: number, height = 10) => ({ x: 0, y, width: 20, height });

describe("overflows", () => {
  it("is false when every run fits its box", () => {
    expect(overflows({ width: 30, height: 30, runs: [run(0), run(10)] })).toBe(false);
  });

  it("finds runs past the box, also in children", () => {
    expect(overflows({ width: 30, height: 15, runs: [run(0), run(10)] })).toBe(true);
    const child = { width: 10, height: 10, runs: [run(0)] };
    expect(overflows({ width: 100, height: 100, children: [child] })).toBe(true);
  });

  it("allows a little slack for tall line boxes", () => {
    const heading = { width: 100, height: 10, runs: [{ x: 0, y: -0.5, width: 20, height: 11.5 }] };
    expect(overflows(heading)).toBe(true);
    expect(overflows(heading, 2)).toBe(false);
  });
});
