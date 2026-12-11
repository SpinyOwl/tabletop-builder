import { describe, expect, it } from "vitest";
import type { Component } from "../model/component";
import type { Table } from "../model/data";
import type { Node } from "../model/node";
import { ProjectSchema, type Project } from "../model/project";
import { richTextToMarkup } from "../model/richtext";
import { walk } from "../model/tree";
import { mechanicsIssues } from "../mechanics/issues";
import { sharedBackMismatch } from "../data/backs";
import { createDemoProject } from "./demo";
import { DEMO_TEXT } from "./demoText";

function nodesOf(component: Component): Node[] {
  const nodes: Node[] = [];
  for (const side of [component.face, component.back])
    if (side) walk(side, (n) => void nodes.push(n));
  return nodes;
}

const allNodes = (project: Project) => project.components.flatMap(nodesOf);

/** {{Field}} names a text layer reads from its row; $-system fields and variables excluded. */
function fieldsOf(component: Component, project: Project): string[] {
  return nodesOf(component).flatMap((n) =>
    n.type === "text"
      ? [...richTextToMarkup(n.content).matchAll(/\{\{([^}$:]+)\}\}/g)]
          .map((m) => m[1]!)
          .filter((name) => !(name in project.variables))
      : [],
  );
}

/** Every cell of the table's translatable columns. */
const translatedCells = (table: Table) =>
  table.columns.filter((c) => c.translatable).flatMap((c) => table.rows.map((r) => r.cells[c.id]));

describe.each(["en", "ru"] as const)("demo project (%s)", (lang) => {
  const project = createDemoProject("Demo", lang);
  const text = DEMO_TEXT[lang];

  it("is a valid project", () => {
    expect(() => ProjectSchema.parse(project)).not.toThrow();
  });

  it("holds every kind of component the editor makes", () => {
    const kinds = new Set(project.components.map((c) => c.kind));
    expect([...kinds].sort()).toEqual(["board", "card", "character", "token"]);
    const shapes = new Set(project.components.map((c) => c.shape.kind));
    expect([...shapes].sort()).toEqual(["ellipse", "hex", "path", "rect"]);
    const types = new Set(allNodes(project).map((n) => n.type));
    for (const t of ["html", "grid", "track", "repeat", "dieline"] as const)
      expect(types).toContain(t);
  });

  it("shows backs, a variant picked per row and moving parts", () => {
    expect(project.components.some((c) => c.back)).toBe(true);
    const templates = project.decks.map((d) =>
      project.components.find((c) => c.id === d.template)!,
    );
    expect(templates.filter((c) => c.sharedBack)).toHaveLength(2);
    for (const c of templates) expect(sharedBackMismatch(project, c)).toBeUndefined();
    const variant = project.components.find((c) => c.extends);
    expect(variant?.name).toBe(text.legendary.name);
    expect(project.decks.some((d) => d.templateColumn)).toBe(true);
    const joints = project.components.flatMap((c) => c.joints.map((j) => j.type));
    expect(joints.sort()).toEqual(["rotate", "slide"]);
    for (const c of project.components.filter((c) => c.parts.length))
      expect(mechanicsIssues(c)).toEqual([]);
  });

  it("keeps the map's terrains and place names in a table", () => {
    expect(project.terrains.map((t) => t.name)).toEqual(Object.values(text.terrains));
    const grids = allNodes(project).filter((n) => n.type === "grid");
    const map = grids.find((g) => g.type === "grid" && g.cellsTable);
    const table = project.tables.find((t) => t.name === text.boards.cells);
    expect(map && map.type === "grid" && map.cellsTable).toBe(table?.id);
    const labels = table!.rows.flatMap((r) => Object.values(r.cells));
    expect(labels).toEqual(expect.arrayContaining(Object.values(text.places)));
  });

  it("is bilingual: translated columns and text variables for fixed captions", () => {
    expect(project.locales).toEqual(lang === "ru" ? ["ru", "en"] : ["en", "ru"]);
    expect(project.defaultLocale).toBe(lang);
    const translated = project.tables.flatMap(translatedCells);
    expect(translated.length).toBeGreaterThan(20);
    for (const cell of translated)
      expect(cell).toEqual({ ru: expect.any(String), en: expect.any(String) });
    const captions = Object.entries(project.variables).filter(
      ([, v]) => v.type === "text" && typeof v.value === "object",
    );
    for (const [, v] of captions)
      expect(v.value).toEqual({ ru: expect.any(String), en: expect.any(String) });
    const markup = [
      ...project.components
        .flatMap(nodesOf)
        .flatMap((n) => (n.type === "text" ? [richTextToMarkup(n.content)] : [])),
      ...project.markups.map((m) => m.html),
    ].join("\n");
    expect(markup).not.toContain("{{t:");
    for (const name of ["title", "quest", "reward", "xp", "health", "mana", "speed", "hint"])
      expect(markup).toContain(`{{${name}}}`);
  });

  it("binds every deck's template to columns of its own table", () => {
    for (const deck of project.decks) {
      const template = project.components.find((c) => c.id === deck.template)!;
      const table = project.tables.find((t) => t.id === deck.table)!;
      const columns = table.columns.map((c) => c.name);
      for (const field of fieldsOf(template, project)) expect(columns).toContain(field);
    }
  });
});

it("writes the demo in Russian when asked", () => {
  const project = createDemoProject("Демо", "ru");
  const names = [
    ...project.components.map((c) => c.name),
    ...project.decks.map((d) => d.name),
    ...project.tables.map((t) => t.name),
  ];
  for (const name of names) expect(name).not.toMatch(/^[A-Za-z ]+$/);
});
