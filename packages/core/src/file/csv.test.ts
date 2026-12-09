import { describe, expect, it } from "vitest";
import { formatCsv, parseCsv } from "./csv";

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
