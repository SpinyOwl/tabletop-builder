import { describe, expect, it } from "vitest";
import { createNode, createProject } from "./factory";
import { MIGRATIONS, migrate, parseProject, ProjectVersionError } from "./migrations";
import { NodeSchema, type GridNode } from "./node";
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
    expect(p.templates.find((c) => c.id === deck.template)?.width).toBe(63);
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

  it("opens version 3 grids: numbering becomes coordinate labels", () => {
    const { schemaVersion: _, terrains: __, ...v3 } = createProject("Old", "board");
    const board = v3.templates[0]!;
    const grid = {
      id: "g",
      type: "grid",
      kind: "hex",
      cols: 2,
      rows: 2,
      cell: 10,
      numbering: true,
    };
    const plain = { ...grid, id: "p", numbering: false };
    board.face.children = [grid, plain] as never;
    board.patches = { g: { numbering: false } };
    const { templates: components, ...rest } = v3;
    const project = parseProject({ ...rest, components, schemaVersion: 3 });
    const [g, p] = project.templates[0]!.face.children as GridNode[];
    expect(project.terrains).toEqual([]);
    expect(g).toMatchObject({ labels: "colrow", orientation: "pointy", cells: {} });
    expect(g).not.toHaveProperty("numbering");
    expect(p!.labels).toBe("none");
    expect(project.templates[0]!.patches).toEqual({ g: { labels: "none" } });
  });

  it("reads v4 tables unchanged, before columns had lists of values", () => {
    const { schemaVersion: _, ...v4 } = createProject("Old", "deck");
    expect(
      parseProject({ ...v4, schemaVersion: 4 }).tables[0]!.columns[0]!.options,
    ).toBeUndefined();
  });

  it("reads v5 keywords with no names in other languages", () => {
    const { schemaVersion: _, ...v5 } = createProject("Old");
    v5.keywords = [{ name: "Haste", style: { bold: true } } as never];
    expect(parseProject({ ...v5, schemaVersion: 5 }).keywords[0]!.names).toEqual({});
  });

  it("drops the kind of v7 components", () => {
    const { schemaVersion: _, templates, ...v7 } = createProject("Old", "deck");
    const components = JSON.parse(JSON.stringify(templates)) as Record<string, unknown>[];
    components[0]!.kind = "card";
    const project = parseProject({ ...v7, components, schemaVersion: 7 });
    expect(project.templates[0]).not.toHaveProperty("kind");
    expect(MIGRATIONS[7]!({ components: [{ id: "c", kind: "token" }] })).toEqual({
      components: [{ id: "c" }],
    });
  });

  it("calls v8 components and their folders templates", () => {
    const { schemaVersion: _, templates: components, ...v8 } = createProject("Old", "deck");
    const folders = [
      { id: "f1", category: "components", name: "Cards" },
      { id: "f2", category: "tables", name: "Data" },
    ];
    const project = parseProject({ ...v8, components, folders, schemaVersion: 8 });
    expect(project.templates).toEqual(components);
    expect(project).not.toHaveProperty("components");
    expect(project.folders.map((f) => f.category)).toEqual(["templates", "tables"]);
  });

  it("turns v9 custom path outlines into editable contours", () => {
    const { schemaVersion: _, templates, ...v9 } = createProject("Old", "deck");
    const old = JSON.parse(JSON.stringify(templates)) as Record<string, unknown>[];
    old[0]!.shape = { kind: "path", d: "M0 0H10V10H0Z" };
    old.push({ ...old[0]!, id: "broken", shape: { kind: "path", d: "M0 0" } });
    const project = parseProject({ ...v9, templates: old, schemaVersion: 9 });
    const shape = project.templates[0]!.shape;
    expect(shape.kind === "custom" && shape.contours[0]!.points).toHaveLength(4);
    expect(project.templates[1]!.shape).toEqual({ kind: "rect" });
  });

  it("has a migration for every version below current", () => {
    for (let v = 1; v < CURRENT_SCHEMA_VERSION; v++) expect(MIGRATIONS[v]).toBeTypeOf("function");
  });
});
