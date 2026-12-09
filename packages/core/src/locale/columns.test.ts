import { describe, expect, it } from "vitest";
import { columnHeaders, groupCell, groupHeaders, headerLocale } from "./columns";

describe("headerLocale", () => {
  it("splits name and language", () => {
    expect(headerLocale("Name@ru")).toEqual({ name: "Name", locale: "ru" });
    expect(headerLocale("Cost")).toEqual({ name: "Cost" });
    expect(headerLocale("@ru")).toEqual({ name: "@ru" });
  });
});

describe("CSV language columns", () => {
  const headers = ["Name", "Cost", "Name@ru"];
  const groups = groupHeaders(headers);

  it("merges language headers into one translatable column", () => {
    expect(groups.map((g) => [g.name, g.translatable])).toEqual([
      ["Name", true],
      ["Cost", false],
    ]);
  });

  it("builds per-language cells, plain header as the default language", () => {
    const record = ["Fireball", 3, "Огненный шар"];
    expect(groupCell(groups[0]!, record, "en")).toEqual({ en: "Fireball", ru: "Огненный шар" });
    expect(groupCell(groups[1]!, record, "en")).toBe(3);
  });

  it("splits translatable columns on export", () => {
    expect(columnHeaders("Name", true, ["en", "ru"])).toEqual(["Name@en", "Name@ru"]);
    expect(columnHeaders("Cost", false, ["en", "ru"])).toEqual(["Cost"]);
  });
});
