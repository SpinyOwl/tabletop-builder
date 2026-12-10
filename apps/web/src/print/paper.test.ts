import { describe, expect, it } from "vitest";
import { paperName } from "./paper";

describe("paperName", () => {
  it("names standard sizes either way round", () => {
    expect(paperName({ width: 210, height: 297 })).toBe("a4");
    expect(paperName({ width: 279.4, height: 215.9 })).toBe("letter");
  });

  it("calls other sizes custom", () => {
    expect(paperName({ width: 200, height: 300 })).toBe("custom");
  });
});
