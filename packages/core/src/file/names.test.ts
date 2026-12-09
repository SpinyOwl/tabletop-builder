import { describe, expect, it } from "vitest";
import { createNamer, safeFileName, splitExtension } from "./names";

describe("file names", () => {
  it("replaces unsafe characters and trailing dots", () => {
    expect(safeFileName('a/b:c*"d', "x")).toBe("a_b_c_d");
    expect(safeFileName("Hero card. ", "x")).toBe("Hero card");
    expect(safeFileName(" ..", "fallback")).toBe("fallback");
    expect(safeFileName("a. . .", "x")).toBe("a");
  });

  it("numbers clashes ignoring case", () => {
    const name = createNamer();
    expect(name("Hero", ".json")).toBe("Hero.json");
    expect(name("hero", ".json")).toBe("hero (2).json");
    expect(name("Hero", ".json")).toBe("Hero (3).json");
    expect(name("Hero", ".csv")).toBe("Hero.csv");
  });

  it("splits the extension", () => {
    expect(splitExtension("art.final.png")).toEqual(["art.final", ".png"]);
    expect(splitExtension("README")).toEqual(["README", ""]);
    expect(splitExtension(".hidden")).toEqual([".hidden", ""]);
  });
});
