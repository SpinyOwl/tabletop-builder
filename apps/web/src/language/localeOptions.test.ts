import { describe, expect, it } from "vitest";
import { matchingOptions, type LocaleOption } from "./localeOptions";

const options: LocaleOption[] = [
  { code: "en", name: "английский" },
  { code: "pt-BR", name: "португальский (Бразилия)", percent: 10 },
  { code: "pl", name: "польский", percent: 0 },
];

describe("matchingOptions", () => {
  it("matches the code or the name, ignoring case", () => {
    expect(matchingOptions(options, "PT").map((o) => o.code)).toEqual(["pt-BR"]);
    expect(matchingOptions(options, "польск").map((o) => o.code)).toEqual(["pl"]);
  });

  it("keeps every option for an empty query", () => {
    expect(matchingOptions(options, "  ")).toHaveLength(3);
  });
});
