import { describe, expect, it } from "vitest";
import { createNode, type TrackNode } from "../model";
import { trackSpaces } from "./spaces";

const track = (init: Partial<TrackNode>) =>
  createNode({ type: "track", w: 100, h: 60, size: 20, ...init }) as TrackNode;

describe("track spaces", () => {
  it("fits spaces clockwise around the box edge", () => {
    const spaces = trackSpaces(track({}));
    expect(spaces).toHaveLength(2 * 5 + 2 * 3 - 4);
    expect(spaces[0]).toMatchObject({ x: 10, y: 10, angle: 0, label: "0", highlight: true });
    expect(spaces[4]).toMatchObject({ x: 90, y: 10 });
    expect(spaces[6]).toMatchObject({ x: 90, y: 50, angle: 90 });
    expect(spaces.at(-1)).toMatchObject({ x: 10, y: 30, angle: 270 });
  });

  it("snakes rows back and forth", () => {
    const spaces = trackSpaces(track({ path: "snake", count: 7 }));
    expect(spaces.map((s) => [s.x, s.y])).toEqual([
      [10, 10],
      [30, 10],
      [50, 10],
      [70, 10],
      [90, 10],
      [90, 50],
      [70, 50],
    ]);
  });

  it("numbers from start by step, highlights every Nth and uses own labels", () => {
    const spaces = trackSpaces(
      track({
        path: "custom",
        d: "M0 0 H90",
        count: 4,
        start: 1,
        step: 0.5,
        highlightEvery: 3,
        labels: ["", "Go"],
      }),
    );
    expect(spaces.map((s) => s.label)).toEqual(["1", "Go", "2", "2.5"]);
    expect(spaces.map((s) => s.highlight)).toEqual([true, false, false, true]);
    expect(spaces[3]).toMatchObject({ x: 90, y: 0, angle: 0 });
  });
});
