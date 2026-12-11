import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { TableSchema } from "../model/data";
import { stepLocale, translationProgress } from "./progress";

function project() {
  const p = createProject("Spells", "deck");
  p.locales = ["en", "ru", "de"];
  p.defaultLocale = "en";
  p.tables = [
    TableSchema.parse({
      id: "cards",
      name: "Cards",
      columns: [
        { id: "name", name: "Name", translatable: true },
        { id: "text", name: "Text", translatable: true },
        { id: "cost", name: "Cost", type: "number" },
      ],
      rows: [
        { id: "r1", cells: { name: { en: "Fireball", ru: "Огненный шар" }, text: { en: "Burn" } } },
        { id: "r2", cells: { name: { en: "Shield", ru: "Щит", de: "Schild" }, text: {} } },
      ],
    }),
  ];
  return p;
}

describe("translationProgress", () => {
  it("counts translatable cells written in the default language", () => {
    expect(translationProgress(project(), "ru")).toEqual({ total: 3, done: 2 });
    expect(translationProgress(project(), "de")).toEqual({ total: 3, done: 1 });
  });

  it("calls the default language complete", () => {
    expect(translationProgress(project(), "en")).toEqual({ total: 3, done: 3 });
  });
});

describe("stepLocale", () => {
  it("moves through the list and wraps round", () => {
    expect(stepLocale(project(), "en", 1)).toBe("ru");
    expect(stepLocale(project(), "de", 1)).toBe("en");
    expect(stepLocale(project(), "en", -1)).toBe("de");
  });
});
