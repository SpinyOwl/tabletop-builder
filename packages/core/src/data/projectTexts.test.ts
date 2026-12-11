import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import type { Project } from "../model/project";
import { parseCsv } from "../file/csv";
import {
  applyProjectTextsCsv,
  projectTexts,
  projectTextsCsv,
  setProjectText,
} from "./projectTexts";

function project(): Project {
  const p = createProject("Spells");
  p.locales = ["en", "ru"];
  p.defaultLocale = "en";
  p.tables.push({
    id: "t",
    name: "Spells",
    key: "name",
    columns: [
      { id: "name", name: "Name", type: "text", translatable: true },
      { id: "cost", name: "Cost", type: "number", translatable: false },
    ],
    rows: [{ id: "r1", cells: { name: { en: "Fire", ru: "Огонь" }, cost: 1 } }],
    source: { kind: "local" },
    trash: [],
  });
  p.variables = {
    title: { type: "text", value: "Wizards" },
    size: { type: "number", value: 3 },
  };
  p.keywords = [{ name: "Burn", names: {}, style: { bold: true }, reminder: { ru: "Горит" } }];
  return p;
}

describe("projectTexts", () => {
  it("lists translatable cells, text variables and keyword reminders", () => {
    const texts = projectTexts(project());
    expect(texts.map((t) => [t.key, t.label, t.values])).toEqual([
      ["cell:t:r1:name", "Spells › Fire › Name", { en: "Fire", ru: "Огонь" }],
      ["var:title", "title", { en: "Wizards", ru: "" }],
      ["keyword:Burn", "Burn", { en: "", ru: "Горит" }],
    ]);
  });

  it("names a row by its first cell when the table has no key", () => {
    const p = project();
    delete p.tables[0]!.key;
    expect(projectTexts(p)[0]!.label).toBe("Spells › Fire › Name");
  });

  it("labels a row with no key text by its number", () => {
    const p = project();
    p.tables[0]!.rows[0]!.cells.name = "";
    expect(projectTexts(p)[0]!.label).toBe("Spells › #1 › Name");
  });
});

describe("setProjectText", () => {
  it("writes one language and keeps a plain value as the default language", () => {
    const p = project();
    setProjectText(p, { kind: "variable", name: "title" }, "ru", "Волшебники");
    setProjectText(p, { kind: "keyword", name: "Burn" }, "en", "Burns");
    setProjectText(p, { kind: "cell", table: "t", row: "r1", column: "name" }, "ru", "Пламя");
    expect(p.variables.title!.value).toEqual({ en: "Wizards", ru: "Волшебники" });
    expect(p.keywords[0]!.reminder).toEqual({ ru: "Горит", en: "Burns" });
    expect(p.tables[0]!.rows[0]!.cells.name).toEqual({ en: "Fire", ru: "Пламя" });
  });
});

describe("project texts CSV", () => {
  it("exports key, place and one column per language", () => {
    const [head, first] = parseCsv(projectTextsCsv(project()));
    expect(head).toEqual(["key", "where", "en", "ru"]);
    expect(first).toEqual(["cell:t:r1:name", "Spells › Fire › Name", "Fire", "Огонь"]);
  });

  it("imports changed non-empty texts and counts unknown keys", () => {
    const p = project();
    const csv = [
      "key,where,ru,de",
      "var:title,,Волшебники,Zauberer",
      "cell:t:r1:name,,Огонь,",
      "keyword:Burn,,,",
      "var:gone,,x,",
    ].join("\n");
    expect(applyProjectTextsCsv(p, csv)).toEqual({ written: 1, unknown: 1 });
    expect(p.variables.title!.value).toEqual({ en: "Wizards", ru: "Волшебники" });
    expect(p.keywords[0]!.reminder).toEqual({ ru: "Горит" });
  });
});
