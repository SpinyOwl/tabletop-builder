import { describe, expect, it } from "vitest";
import { gridStepOf, stepInGrid, type TileSpot } from "./gridNav";

/** Two rows of three, then a group of two below: tops 0, 100, 250. */
const spots: TileSpot[] = [
  { top: 0, center: 50 },
  { top: 0, center: 150 },
  { top: 0, center: 250 },
  { top: 100, center: 50 },
  { top: 100, center: 150 },
  { top: 100, center: 250 },
  { top: 250, center: 50 },
  { top: 250, center: 150 },
];

describe("stepInGrid", () => {
  it("steps through the reading order and stops at the ends", () => {
    expect(stepInGrid(spots, 2, "right")).toBe(3);
    expect(stepInGrid(spots, 3, "left")).toBe(2);
    expect(stepInGrid(spots, 0, "left")).toBe(0);
    expect(stepInGrid(spots, 7, "right")).toBe(7);
    expect(stepInGrid(spots, 4, "first")).toBe(0);
    expect(stepInGrid(spots, 4, "last")).toBe(7);
  });

  it("goes to the nearest tile of the next or previous row", () => {
    expect(stepInGrid(spots, 1, "down")).toBe(4);
    expect(stepInGrid(spots, 5, "down")).toBe(7);
    expect(stepInGrid(spots, 7, "up")).toBe(4);
    expect(stepInGrid(spots, 1, "up")).toBe(1);
  });

  it("maps keys to steps", () => {
    expect(gridStepOf("ArrowDown")).toBe("down");
    expect(gridStepOf("Home")).toBe("first");
    expect(gridStepOf("a")).toBeUndefined();
  });
});
