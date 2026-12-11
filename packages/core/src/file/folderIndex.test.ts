import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { projectFileIndex } from "./folderIndex";

describe("project file index", () => {
  it("lists the folder's files with the resource each one holds", () => {
    const project = createProject("Spells", "deck");
    project.assets.push({ id: "a1", name: "Fire.png", hash: "h", mime: "image/png" } as never);
    const index = projectFileIndex(project);
    const byPath = new Map(index.map((f) => [f.path, f]));
    const template = project.templates[0]!;
    const table = project.tables[0]!;
    expect(index[0]).toEqual({ path: "project.json" });
    expect(byPath.get(`templates/${template.name}.json`)?.ref).toEqual({
      kind: "template",
      id: template.id,
    });
    expect(byPath.get(`tables/${table.name}.csv`)?.ref).toEqual({ kind: "table", id: table.id });
    expect(byPath.get("variables.json")?.category).toBe("variables");
    expect(byPath.get("assets/Fire.png")?.ref).toEqual({ kind: "asset", id: "a1" });
  });
});
