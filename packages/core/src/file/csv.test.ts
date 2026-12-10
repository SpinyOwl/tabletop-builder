import { describe, expect, it } from "vitest";
import { csvRecords, formatCsv, parseCsv, sheetRecords } from "./csv";

describe("csv", () => {
  it("quotes only fields that need it", () => {
    expect(formatCsv([["a", "b,c", 'say "hi"', "line\nbreak", " pad"]])).toBe(
      'a,"b,c","say ""hi""","line\nbreak"," pad"\r\n',
    );
  });

  it("round-trips tricky fields", () => {
    const records = [
      ["#id", "Name"],
      ["r1", 'quote " and, comma'],
      ["r2", "multi\r\nline"],
      ["r3", ""],
    ];
    expect(parseCsv(formatCsv(records))).toEqual(records);
  });

  it("accepts LF, a BOM and a missing final newline", () => {
    expect(parseCsv("﻿a,b\nc,d")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });
});

describe("sheetRecords", () => {
  it("turns spreadsheet cells into text, dates as YYYY-MM-DD", () => {
    expect(
      sheetRecords([
        ["Fire", 3, true, null],
        [new Date(Date.UTC(2026, 11, 10)), new Date(Date.UTC(2026, 0, 2, 9, 5)), 2.5, false],
      ]),
    ).toEqual([
      ["Fire", "3", "true", ""],
      ["2026-12-10", "2026-01-02 09:05", "2.5", "false"],
    ]);
  });

  it("passes parsed records through and parses text", () => {
    expect(csvRecords([["a"]])).toEqual([["a"]]);
    expect(csvRecords("a,b")).toEqual([["a", "b"]]);
  });
});
