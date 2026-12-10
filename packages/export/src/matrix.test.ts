import { describe, expect, it } from "vitest";
import { createNode } from "@ttb/core";
import { IDENTITY, apply, multiply, nodeMatrix, translate } from "./matrix";

const close = (p: { x: number; y: number }) => ({ x: +p.x.toFixed(6), y: +p.y.toFixed(6) });

describe("matrix", () => {
  it("applies the inner transform first", () => {
    const m = multiply(translate(10, 0), [2, 0, 0, 2, 0, 0]);
    expect(apply(m, 1, 1)).toEqual({ x: 12, y: 2 });
    expect(multiply(IDENTITY, m)).toEqual(m);
  });

  it("moves a plain node by its offset", () => {
    const rect = createNode({
      type: "rect",
      w: 10,
      h: 4,
      transform: { x: 5, y: 6, rotate: 0, scaleX: 1, scaleY: 1 },
    });
    expect(nodeMatrix(rect)).toEqual(translate(5, 6));
  });

  it("turns and scales a node about its centre, as the renderer does", () => {
    const rect = createNode({
      type: "rect",
      w: 10,
      h: 4,
      transform: { x: 0, y: 0, rotate: 90, scaleX: 1, scaleY: 1 },
    });
    // The centre (5, 2) stays; the top-left corner swings to (7, -3).
    expect(close(apply(nodeMatrix(rect), 5, 2))).toEqual({ x: 5, y: 2 });
    expect(close(apply(nodeMatrix(rect), 0, 0))).toEqual({ x: 7, y: -3 });
    const scaled = createNode({
      type: "rect",
      w: 10,
      h: 4,
      transform: { x: 0, y: 0, rotate: 0, scaleX: 2, scaleY: 1 },
    });
    expect(close(apply(nodeMatrix(scaled), 0, 0))).toEqual({ x: -5, y: 0 });
  });
});
