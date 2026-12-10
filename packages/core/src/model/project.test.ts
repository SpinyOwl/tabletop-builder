import { describe, expect, it } from "vitest";
import { createNode, createProject } from "./factory";
import { MIGRATIONS, migrate, parseProject, ProjectVersionError } from "./migrations";
import { NodeSchema } from "./node";
import { CURRENT_SCHEMA_VERSION } from "./project";

describe("createProject", () => {
  it("builds a valid blank project", () => {
    const p = createProject("Blank");
    expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
    expect(p.printProfiles).toHaveLength(1);
  });

  it("builds a deck preset: template × table", () => {
    const p = createProject("Spells", "deck");
    const deck = p.decks[0]!;
    expect(p.components.find((c) => c.id === deck.template)?.kind).toBe("card");
    expect(p.tables.find((t) => t.id === deck.table)?.rows).toHaveLength(3);
    expect(parseProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
});

describe("NodeSchema", () => {
  it("fills defaults", () => {
    const n = NodeSchema.parse({ id: "a", type: "rect", w: 10, h: 5 });
    expect(n).toMatchObject({
      visible: true,
      effects: [],
      export: { print: true, digital: true, guide: false, lowInk: true },
      transform: { x: 0, y: 0, rotate: 0 },
    });
  });

  it("parses nested groups and repeaters", () => {
    const pip = createNode({ type: "ellipse", w: 3, h: 3 });
    const rep = createNode({
      type: "repeat",
      child: pip,
      bind: { count: { kind: "template", template: "{{Power}}" } },
    });
    const g = createNode({ type: "group", children: [rep] });
    expect(NodeSchema.parse(JSON.parse(JSON.stringify(g)))).toEqual(g);
  });

  it("rejects unknown node types", () => {
    expect(() => NodeSchema.parse({ id: "a", type: "blob" })).toThrow();
  });
});

describe("migrate", () => {
  it("runs steps in order up to the target", () => {
    const steps = {
      0: (d: Record<string, unknown>) => ({ ...d, title: undefined, name: d.title }),
      1: (d: Record<string, unknown>) => ({ ...d, locales: ["en"] }),
    };
    expect(migrate({ title: "Old" }, steps, 2)).toMatchObject({
      name: "Old",
      locales: ["en"],
      schemaVersion: 2,
    });
  });

  it("refuses documents from a newer app", () => {
    expect(() => migrate({ schemaVersion: CURRENT_SCHEMA_VERSION + 1 })).toThrow(
      ProjectVersionError,
    );
  });

  it("opens version 1 documents with no folders", () => {
    const { schemaVersion: _, folders: __, ...v1 } = createProject("Old");
    expect(parseProject({ ...v1, schemaVersion: 1 }).folders).toEqual([]);
  });

  it("opens version 2 documents with no markups or stylesheets", () => {
    const { schemaVersion: _, markups: __, stylesheets: ___, ...v2 } = createProject("Old");
    const project = parseProject({ ...v2, schemaVersion: 2 });
    expect(project.markups).toEqual([]);
    expect(project.stylesheets).toEqual([]);
  });

  it("has a migration for every version below current", () => {
    for (let v = 1; v < CURRENT_SCHEMA_VERSION; v++) expect(MIGRATIONS[v]).toBeTypeOf("function");
  });
});
