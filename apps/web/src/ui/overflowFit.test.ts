import { describe, expect, it } from "vitest";
import { fittingCount } from "./overflowFit";

describe("fittingCount", () => {
  it("keeps every item when all fit without the more button", () => {
    expect(fittingCount([50, 50, 50], 166, 8, 32)).toBe(3);
  });

  it("drops items from the end and leaves room for the more button", () => {
    expect(fittingCount([50, 50, 50], 160, 8, 32)).toBe(2);
    expect(fittingCount([50, 50, 50], 100, 8, 32)).toBe(1);
  });

  it("can hide everything behind the more button", () => {
    expect(fittingCount([80, 80], 40, 8, 32)).toBe(0);
  });
});
