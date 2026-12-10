import { describe, expect, it } from "vitest";
import { cellLabel, columnLetters } from "./labels";

const g = { kind: "hex" as const, cols: 16, rows: 18, cell: 25 };

describe("cell labels", () => {
  it("prints wargame column-row, A1 and axial coordinates", () => {
    expect(cellLabel(g, { col: 2, row: 3 }, "colrow")).toBe("0304");
    expect(cellLabel({ ...g, cols: 120 }, { col: 2, row: 3 }, "colrow")).toBe("003004");
    expect(cellLabel(g, { col: 2, row: 3 }, "a1")).toBe("C4");
    expect(cellLabel(g, { col: 2, row: 3 }, "axial")).toBe("1,3");
    expect(cellLabel(g, { col: 2, row: 3 }, "none")).toBe("");
  });

  it("names columns past Z like a spreadsheet", () => {
    expect([0, 25, 26, 27, 701, 702].map(columnLetters)).toEqual([
      "A",
      "Z",
      "AA",
      "AB",
      "ZZ",
      "AAA",
    ]);
  });
});
