import { describe, expect, it } from "vitest";
import { addDeckFrom, addEmptyTable, createProject } from "./factory";

describe("addDeckFrom", () => {
  it("adds sample template and table when no source is given", () => {
    const project = createProject("P");
    const deck = addDeckFrom(project, "Spells");
    expect(project.templates.map((t) => t.id)).toContain(deck.template);
    const table = project.tables.find((t) => t.id === deck.table)!;
    expect(table.name).toBe("Spells");
    expect(table.rows.length).toBeGreaterThan(0);
    expect(deck.countColumn).toBe(table.columns.find((c) => c.name === "Count")?.id);
  });

  it("reuses an existing template and table by id", () => {
    const project = createProject("P", "deck");
    const [template, table] = [project.templates[0]!, project.tables[0]!];
    const deck = addDeckFrom(project, "Second", { template: template.id, table: table.id });
    expect(deck).toMatchObject({ template: template.id, table: table.id });
    expect(project.templates).toHaveLength(1);
    expect(project.tables).toHaveLength(1);
  });

  it("adds only the missing source", () => {
    const project = createProject("P", "deck");
    const deck = addDeckFrom(project, "Колода", { table: project.tables[0]!.id }, "ru");
    expect(project.tables).toHaveLength(1);
    expect(project.templates).toHaveLength(2);
    expect(project.templates.find((t) => t.id === deck.template)!.name).toContain("Колода");
  });
});

describe("addEmptyTable", () => {
  it("adds one name column and no rows, named apart from the others", () => {
    const project = createProject("P");
    addEmptyTable(project, "Таблица", "ru");
    const table = addEmptyTable(project, "Таблица", "ru");
    expect(table.name).toBe("Таблица 2");
    expect(table.columns.map((c) => c.name)).toEqual(["Название"]);
    expect(table.rows).toEqual([]);
  });
});
