import { describe, expect, it } from "vitest";
import { createProject } from "@ttb/core";
import { FontLibrary } from "@ttb/export";
import { exportContext } from "./exportContext";

describe("exportContext", () => {
  it("draws for the target with the profile's variant and embedded images", () => {
    const ctx = exportContext(
      createProject("p"),
      { variant: "bw" },
      new FontLibrary(),
      new Map([["a", "data:x"]]),
      "print",
    );
    expect(ctx.target).toBe("print");
    expect(ctx.variant).toBe("bw");
    expect(ctx.assetHref("a")).toBe("data:x");
    expect(ctx.assetHref("b")).toBeUndefined();
    expect(
      ctx.outline?.("A", { family: "X", size: 3, weight: 400, italic: false }, 0),
    ).toBeUndefined();
  });
});
