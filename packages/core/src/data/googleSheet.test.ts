import { describe, expect, it } from "vitest";
import type { Table } from "../model/data";
import { idsByPosition, sheetCsvUrl } from "./googleSheet";

describe("sheetCsvUrl", () => {
  it("turns published and shared links into CSV links", () => {
    expect(
      sheetCsvUrl("https://docs.google.com/spreadsheets/d/e/2PACX-abc/pubhtml?gid=5&single=true"),
    ).toBe("https://docs.google.com/spreadsheets/d/e/2PACX-abc/pub?output=csv&gid=5");
    expect(sheetCsvUrl(" https://docs.google.com/spreadsheets/d/e/2PACX-abc/pub?output=csv ")).toBe(
      "https://docs.google.com/spreadsheets/d/e/2PACX-abc/pub?output=csv",
    );
    expect(sheetCsvUrl("https://docs.google.com/spreadsheets/d/1AbC_d-e/edit#gid=42")).toBe(
      "https://docs.google.com/spreadsheets/d/1AbC_d-e/export?format=csv&gid=42",
    );
  });

  it("rejects other links", () => {
    expect(sheetCsvUrl("not a link")).toBeUndefined();
    expect(sheetCsvUrl("https://example.com/spreadsheets/d/x/edit")).toBeUndefined();
    expect(sheetCsvUrl("https://docs.google.com/document/d/x/edit")).toBeUndefined();
  });
});

describe("idsByPosition", () => {
  it("reuses row ids in order, then makes new ones", () => {
    const table = { rows: [{ id: "a" }, { id: "b" }] } as unknown as Table;
    const next = idsByPosition(table);
    expect([next(), next()]).toEqual(["a", "b"]);
    expect(next()).toMatch(/^r_/);
  });
});
