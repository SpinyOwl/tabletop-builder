import { describe, expect, it } from "vitest";
import { createProject, duplicateResource } from "@ttb/core";
import { sourceFileAt } from "./sourceFiles";
import { sourceLinks } from "./sourceLinks";

describe("source links", () => {
  it("links the ids a deck file names to those resources' files, not to itself", () => {
    const project = createProject("Spells", "deck");
    const deck = project.decks[0]!;
    const own = `src/d/${deck.id}.json`;
    const text = sourceFileAt(project, own)!.text;
    const links = sourceLinks(project, text, own);
    const targets = new Set(links.map((l) => l.target));
    expect(targets).toContain(`src/c/${project.templates[0]!.id}.json`);
    expect(targets).toContain(`src/t/${project.tables[0]!.id}.json`);
    expect(targets).not.toContain(own);
    for (const link of links) expect(text[link.start - 1]).toBe('"');
    const template = links.find((l) => l.target.startsWith("src/c/"))!;
    expect(text.slice(template.start, template.end)).toBe(project.templates[0]!.id);
  });

  it("leads a table column id to its table's settings", () => {
    const project = createProject("Spells", "deck");
    const table = project.tables[0]!;
    const column = table.columns[0]!.id;
    const links = sourceLinks(project, `{ "bind": "${column}", "x": "plain" }`, "src/file/x.json");
    expect(links).toEqual([
      { start: 11, end: 11 + column.length, target: `src/t/${table.id}.json` },
    ]);
  });

  it("leaves out column ids that a duplicated table shares with its original", () => {
    const project = createProject("Spells", "deck");
    const table = project.tables[0]!;
    duplicateResource(project, { kind: "table", id: table.id });
    const own = `src/t/${table.id}.json`;
    const text = sourceFileAt(project, own)!.text;
    expect(sourceLinks(project, text, own)).toEqual([]);
  });

  it("links values only: an object key named like an id is a field name", () => {
    const project = createProject("Spells", "deck");
    const table = project.tables[0]!;
    const text = `{ "${table.id}": "${table.id}" }`;
    const links = sourceLinks(project, text, "src/file/x.json");
    expect(links.map((l) => text.slice(l.start, l.end))).toEqual([table.id]);
    expect(links[0]!.start).toBe(text.lastIndexOf(table.id));
  });
});
