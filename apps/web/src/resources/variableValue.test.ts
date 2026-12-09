import { describe, expect, it } from "vitest";
import { createProject, type Variable } from "@ttb/core";
import {
  inputLocales,
  isNewVariableName,
  variableInput,
  withInput,
  withLocaleValue,
  withType,
} from "./variableValue";

function project(locales = ["en", "ru"]) {
  const p = createProject("Vars");
  p.locales = locales;
  p.defaultLocale = "en";
  p.variables = { game: { type: "text", value: "Ashes" } };
  return p;
}

const text: Variable = { type: "text", value: "Ashes" };

describe("variable values", () => {
  it("accepts only new, valid names", () => {
    expect(isNewVariableName(project(), "version")).toBe(true);
    expect(isNewVariableName(project(), "game")).toBe(false);
    expect(isNewVariableName(project(), "$index")).toBe(false);
    expect(isNewVariableName(project(), "2nd")).toBe(false);
  });

  it("gives text an input per language only in multi-language projects", () => {
    expect(inputLocales(text, project())).toEqual(["en", "ru"]);
    expect(inputLocales(text, project(["en"]))).toEqual(["en"]);
    expect(inputLocales({ type: "number", value: 3 }, project())).toEqual(["en"]);
  });

  it("reads plain and per-language values", () => {
    expect(variableInput("Ashes", "ru")).toBe("Ashes");
    expect(variableInput({ en: "Ashes" }, "ru")).toBe("");
    expect(variableInput(3, "en")).toBe("3");
    expect(variableInput(null, "en")).toBe("");
  });

  it("splits a plain text into languages on the first translation", () => {
    expect(withInput(text, "Пепел", "ru", project()).value).toEqual({ en: "Ashes", ru: "Пепел" });
    expect(withInput(text, "Dust", "en", project(["en"])).value).toBe("Dust");
  });

  it("keeps numbers numeric", () => {
    const n: Variable = { type: "number", value: 1 };
    expect(withInput(n, "4.5", "en", project()).value).toBe(4.5);
    expect(withInput(n, "x", "en", project()).value).toBe("x");
    expect(withType({ type: "text", value: { en: "7", ru: "семь" } }, "number", project())).toEqual(
      { type: "number", value: 7 },
    );
  });

  it("sets one language of a localized value", () => {
    expect(withLocaleValue(undefined, "Fast", "en", project())).toEqual({ en: "Fast" });
    expect(withLocaleValue({ en: "Fast" }, "Быстро", "ru", project())).toEqual({
      en: "Fast",
      ru: "Быстро",
    });
    expect(withLocaleValue({ en: "Fast" }, "Quick", "en", project(["en"]))).toBe("Quick");
  });
});
