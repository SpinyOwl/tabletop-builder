import { describe, expect, it } from "vitest";
import {
  createTemplate,
  createGroup,
  createProject,
  DeckSchema,
  TableSchema,
  type Project,
} from "@ttb/core";
import { planExport } from "./plan";

function project(): Project {
  const p = { ...createProject("p"), locales: ["ru", "en"], defaultLocale: "ru" };
  const template = createTemplate("card", { id: "tpl", name: "Spell", sharedBack: "back" });
  const variant = createTemplate("card", { id: "var", name: "Rare", extends: "tpl" });
  const back = createTemplate("card", { id: "back", name: "Back" });
  const token = createTemplate("token", { id: "tok", name: "Token", back: createGroup([]) });
  p.templates = [template, variant, back, token];
  p.tables = [
    TableSchema.parse({
      id: "t",
      name: "Spells",
      columns: [
        { id: "n", name: "Name" },
        { id: "c", name: "Count", type: "number" },
      ],
      rows: [
        { id: "r1", cells: { n: "Fire", c: 2 } },
        { id: "r2", cells: { n: "Ice", c: 1 } },
      ],
    }),
  ];
  p.decks = [
    DeckSchema.parse({
      id: "d",
      name: "Spells",
      template: "tpl",
      table: "t",
      countColumn: "c",
    }),
  ];
  return p;
}

const profile = { locales: "all" as const, fileNamePattern: "{{Name}}_{{$locale}}" };

describe("planExport", () => {
  it("lists a deck's cards per language with backs and unique names", () => {
    const { sets, problems } = planExport(
      project(),
      { kind: "deck", id: "d" },
      profile,
      "2026-12-10",
    );
    expect(problems).toEqual([]);
    expect(sets.map((s) => s.locale)).toEqual(["ru", "en"]);
    expect(sets[0]!.cards.map((c) => c.name)).toEqual(["Fire_ru", "Fire_ru (2)", "Ice_ru"]);
    expect(sets[1]!.cards[2]!.scope).toMatchObject({ index: 3, total: 3, req: { locale: "en" } });
    expect(sets[0]!.cards[0]!.back).toMatchObject({ template: { id: "back" }, side: "face" });
  });

  it("exports one template with its own back side", () => {
    const { sets } = planExport(
      project(),
      { kind: "template", id: "tok" },
      { locales: "default", fileNamePattern: "{{$index:02}}" },
      "2026-12-10",
    );
    expect(sets).toHaveLength(1);
    expect(sets[0]!.cards.map((c) => [c.template.id, c.name, c.back?.side])).toEqual([
      ["tok", "01", "back"],
    ]);
  });

  it("exports decks, then templates no deck draws, for the whole project", () => {
    const { sets } = planExport(project(), { kind: "project" }, profile, "2026-12-10");
    expect(sets[0]!.cards.map((c) => c.template.id)).toEqual(["tpl", "tpl", "tpl", "tok"]);
  });

  it("reports deck problems once", () => {
    const p = project();
    p.decks[0]!.table = "missing";
    const { sets, problems } = planExport(p, { kind: "deck", id: "d" }, profile, "2026-12-10");
    expect(problems).toEqual([{ kind: "noTable", deck: "d" }]);
    expect(sets[0]!.cards).toEqual([]);
  });
});
