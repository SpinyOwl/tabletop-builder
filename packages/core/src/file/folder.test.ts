import { strFromU8, strToU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { createTemplate, createProject } from "../model/factory";
import { CURRENT_SCHEMA_VERSION } from "../model/project";
import { projectPaths, readProjectFolder, writeProjectFolder, type ProjectFiles } from "./folder";

const generator = { name: "Tabletop Builder", version: "0.1.0" };

function projectWithAsset() {
  const p = createProject("Spells", "deck");
  p.assets.push({ id: "h1", name: "art.png", mime: "image/png", size: 3, kind: "image" });
  return { project: p, assets: new Map([["h1", new Uint8Array([1, 2, 3])]]) };
}

const json = (files: ProjectFiles, path: string) => JSON.parse(strFromU8(files.get(path)!));

describe("project folder", () => {
  it("round-trips a project with assets", () => {
    const { project, assets } = projectWithAsset();
    const back = readProjectFolder(writeProjectFolder(project, assets, generator));
    expect(back.project).toEqual(project);
    expect(back.assets).toEqual(assets);
    expect(back.missing).toEqual([]);
    expect(back.generator).toEqual(generator);
  });

  it("lays out one file per resource, named by resource name", () => {
    const { project, assets } = projectWithAsset();
    const files = writeProjectFolder(project, assets, generator);
    const deck = project.decks[0]!;
    const table = project.tables[0]!;
    expect([...files.keys()].sort()).toEqual(
      [
        "project.json",
        `templates/${project.templates[0]!.name}.json`,
        `decks/${deck.name}.json`,
        `tables/${table.name}.json`,
        `tables/${table.name}.csv`,
        `print-profiles/${project.printProfiles[0]!.name}.json`,
        "variables.json",
        "icons.json",
        "keywords.json",
        "fonts.json",
        "assets.json",
        "assets/art.png",
      ].sort(),
    );
    const manifest = json(files, "project.json");
    expect(manifest).toMatchObject({ schemaVersion: CURRENT_SCHEMA_VERSION, generator });
    expect(manifest.templates).toBeUndefined();
    expect(json(files, `tables/${table.name}.json`).rows).toBeUndefined();
    expect(json(files, "assets.json")[0]).toMatchObject({ id: "h1", file: "art.png" });
  });

  it("numbers files of resources with the same name", () => {
    const p = createProject("X");
    p.templates.push(createTemplate("card", { name: "Hero" }));
    p.templates.push(createTemplate("card", { name: "hero" }));
    const files = writeProjectFolder(p, new Map(), generator);
    expect(files.has("templates/Hero.json")).toBe(true);
    expect(files.has("templates/hero (2).json")).toBe(true);
    expect(readProjectFolder(files).project.templates).toHaveLength(2);
  });

  it("reads templates from the components folder of schema 8 and drops it on the next save", () => {
    const p = createProject("Old", "deck");
    const files = writeProjectFolder(p, new Map(), generator);
    for (const path of [...files.keys()].filter((k) => k.startsWith("templates/"))) {
      files.set(path.replace("templates/", "components/"), files.get(path)!);
      files.delete(path);
    }
    const manifest = json(files, "project.json");
    files.set("project.json", strToU8(JSON.stringify({ ...manifest, schemaVersion: 8 })));
    const back = readProjectFolder(files).project;
    expect(back.templates.map((t) => t.id)).toEqual(p.templates.map((t) => t.id));
    expect(projectPaths(files).some((path) => path.startsWith("components/"))).toBe(true);
  });

  it("reports missing assets", () => {
    const { project } = projectWithAsset();
    expect(readProjectFolder(writeProjectFolder(project, new Map(), generator)).missing).toEqual([
      "h1",
    ]);
  });

  it("takes rows edited in the CSV", () => {
    const { project, assets } = projectWithAsset();
    const files = writeProjectFolder(project, assets, generator);
    const table = project.tables[0]!;
    const path = `tables/${table.name}.csv`;
    const [header] = strFromU8(files.get(path)!).split("\r\n");
    files.set(path, strToU8(`${header}\r\n,Extra card,1,Text,2\r\n`));
    const rows = readProjectFolder(files, () => "r_new").project.tables[0]!.rows;
    expect(rows).toHaveLength(1);
    expect(rows[0]!.id).toBe("r_new");
  });

  it("tells the project's files from the user's", () => {
    const { project, assets } = projectWithAsset();
    const files = writeProjectFolder(project, assets, generator);
    const own = [...files.keys()].sort();
    files.set("README.md", strToU8("notes"));
    files.set("assets/sketch.png", new Uint8Array([7]));
    files.set("decks/old/notes.json", strToU8("{}"));
    expect(projectPaths(files).sort()).toEqual(own);
  });

  it("stores markups and stylesheets as plain .html and .css files", () => {
    const { project, assets } = projectWithAsset();
    project.folders.push({ id: "f1", category: "templates", name: "Cards" });
    project.markups.push({ id: "mk1", name: "Spell", folder: "f1", html: "<div>{{Name}}</div>\n" });
    project.stylesheets.push({ id: "css1", name: "base", folder: undefined, css: ".a{}" });
    const files = writeProjectFolder(project, assets, generator);
    expect(strFromU8(files.get("markup/Spell.html")!)).toBe(
      '<!-- ttb {"id":"mk1","folder":"f1"} -->\n<div>{{Name}}</div>\n',
    );
    expect(strFromU8(files.get("styles/base.css")!)).toBe('/* ttb {"id":"css1"} */\n.a{}');
    expect(projectPaths(files)).toEqual(
      expect.arrayContaining(["markup/Spell.html", "styles/base.css"]),
    );
    const back = readProjectFolder(files).project;
    expect(back.markups).toEqual([
      { id: "mk1", name: "Spell", folder: "f1", html: "<div>{{Name}}</div>\n" },
    ]);
    expect(back.stylesheets).toEqual([{ id: "css1", name: "base", css: ".a{}" }]);
  });

  it("reads markup files added by hand, without a header", () => {
    const { project, assets } = projectWithAsset();
    const files = writeProjectFolder(project, assets, generator);
    files.set("markup/Token.html", strToU8("<b>{{Name}}</b>"));
    const [markup] = readProjectFolder(files).project.markups;
    expect(markup).toMatchObject({ name: "Token", html: "<b>{{Name}}</b>" });
    expect(markup!.id).toMatch(/^mk/);
  });

  it("rejects a folder without project.json", () => {
    expect(() => readProjectFolder(new Map())).toThrow(/project.json/);
  });
});
