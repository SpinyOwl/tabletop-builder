import { describe, expect, it } from "vitest";
import { fitGrid } from "./index";

describe("fitGrid", () => {
  it("fits 9 poker cards on A4", () => {
    expect(fitGrid({ width: 210, height: 297 }, { width: 63, height: 88 }, 5, 0)).toEqual({
      columns: 3,
      rows: 3,
      perSheet: 9,
    });
  });

  it("returns zero when the item is larger than the sheet", () => {
    expect(fitGrid({ width: 50, height: 50 }, { width: 63, height: 88 }, 0, 0).perSheet).toBe(0);
  });
});
