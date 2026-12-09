import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { projectVariable } from "./variables";

function project() {
  const p = createProject("Vars");
  p.locales = ["en", "ru"];
  p.defaultLocale = "en";
  p.variables = {
    game: { type: "text", value: { en: "Ashes", ru: "Пепел" } },
    version: { type: "number", value: 3 },
  };
  return p;
}

const en = { locale: "en", fallback: "en" };
const ru = { locale: "ru", fallback: "en" };

describe("projectVariable", () => {
  it("resolves by name and with the project. prefix, per language", () => {
    expect(projectVariable(project(), "game", en)?.value).toBe("Ashes");
    expect(projectVariable(project(), "project.game", ru)?.value).toBe("Пепел");
    expect(projectVariable(project(), "version", ru)).toEqual({ value: 3, missing: false });
  });

  it("is undefined for an unknown variable", () => {
    expect(projectVariable(project(), "missing", en)).toBeUndefined();
  });

  it("falls back to the default language", () => {
    const p = project();
    p.variables.game!.value = { en: "Ashes" };
    expect(projectVariable(p, "game", ru)).toEqual({ value: "Ashes", missing: true });
  });
});
