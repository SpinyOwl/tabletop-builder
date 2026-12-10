import { describe, expect, it } from "vitest";
import { createNode } from "@ttb/core";
import { applySize, sizeOf } from "./geometry";

describe("node size", () => {
  it("resizes html blocks by their own w and h", () => {
    const block = createNode({ type: "html", w: 40, h: 25 });
    applySize(block, 30, 20);
    expect(sizeOf(block)).toEqual({ w: 30, h: 20 });
  });

  it("has no size for groups", () => {
    expect(sizeOf(createNode({ type: "group", children: [] }))).toBeUndefined();
  });
});
