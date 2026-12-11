import { describe, expect, it } from "vitest";
import { createComponent, createNode, createProject } from "./factory";
import { parseProject } from "./migrations";
import type { TextNode } from "./node";

function v6Project(deckReadsTable = false) {
  const { schemaVersion: _, ...doc } = createProject("Old", "deck");
  const card = createComponent("card");
  const text = createNode({ type: "text", box: { w: 10, h: 10, fit: "none" } });
  text.content = [
    { t: "translation", key: "health" } as never,
    { t: "text", text: ": " },
    { t: "field", name: "Health" },
  ];
  card.face.children.push(text);
  doc.markups = [{ id: "m", name: "Card", html: "<b>{{ t:mana }}</b> {{t:gone}}" }];
  doc.components.push(card);
  doc.variables = { health: { type: "number", value: 3 } as never };
  doc.tables.push({
    id: "tr",
    name: "Translations",
    key: "k",
    columns: [
      { id: "k", name: "Key", type: "text", translatable: false },
      { id: "x", name: "Text", type: "text", translatable: true },
    ],
    rows: [
      { id: "r1", cells: { k: "health", x: { en: "Health", ru: "Здоровье" } } },
      { id: "r2", cells: { k: "mana", x: { en: "Mana" } } },
    ],
    source: { kind: "local" },
    trash: [],
  } as never);
  if (deckReadsTable) doc.decks[0]!.table = "tr";
  return { ...doc, translationTable: "tr", schemaVersion: 6 };
}

const card = (p: ReturnType<typeof parseProject>) => p.components.at(-1)!;

describe("v7: captions become variables", () => {
  it("turns each row into a text variable and {{t:key}} into {{project.name}}", () => {
    const project = parseProject(v6Project());
    expect(project.variables.mana).toMatchObject({ type: "text", value: { en: "Mana" } });
    expect(project.variables.health_2).toMatchObject({
      type: "text",
      value: { en: "Health", ru: "Здоровье" },
    });
    expect(project.variables.health).toMatchObject({ type: "number", value: 3 });
    expect((card(project).face.children[0] as TextNode).content[0]).toEqual({
      t: "field",
      name: "project.health_2",
    });
    expect(project.markups[0]!.html).toBe("<b>{{project.mana}}</b> {{project.gone}}");
  });

  it("drops the translation table", () => {
    const project = parseProject(v6Project());
    expect(project.tables.map((t) => t.id)).not.toContain("tr");
    expect(project).not.toHaveProperty("translationTable");
  });

  it("keeps the table when a deck reads its rows", () => {
    const project = parseProject(v6Project(true));
    expect(project.tables.map((t) => t.id)).toContain("tr");
  });
});
