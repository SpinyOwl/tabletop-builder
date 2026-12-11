import { describe, expect, it } from "vitest";
import type { Asset, Project } from "../model/project";
import { ProjectSchema } from "../model/project";
import { richTextToMarkup } from "../model/richtext";
import { walk } from "../model/tree";
import { findKeyword } from "../data/keywords";
import type { Node } from "../model/node";
import { createDemoProject } from "./demo";
import { DEMO_FILES, demoImages } from "./demoArt";
import { addDemoResources, DEMO_FONT } from "./demoResources";
import { DEMO_TEXT } from "./demoText";

function fakeAssets(): Map<string, Asset> {
  const names = [...demoImages().map((i) => i.name), DEMO_FILES.font];
  return new Map(
    names.map((name, i) => [
      name,
      {
        id: `a${i}`,
        name,
        mime: name.endsWith(".ttf") ? "font/ttf" : "image/svg+xml",
        size: 10,
        kind: name.endsWith(".ttf") ? "font" : "image",
      } satisfies Asset,
    ]),
  );
}

const nodes = (project: Project): Node[] => {
  const all: Node[] = [];
  for (const c of project.templates) walk(c.face, (n) => void all.push(n));
  return all;
};

/** Names of every layer on both sides of a template. */
function layerNames(template: Project["templates"][number]): string[] {
  const all: string[] = [];
  for (const side of [template.face, ...(template.back ? [template.back] : [])])
    walk(side, (n) => void (n.name && all.push(n.name)));
  return all;
}

/** Every text a card can show: table cells in all languages and text layers. */
function allText(project: Project): string {
  const cells = project.tables.flatMap((t) =>
    t.rows.flatMap((r) =>
      Object.values(r.cells).flatMap((v) => (v && typeof v === "object" ? Object.values(v) : [v])),
    ),
  );
  const layers = nodes(project).flatMap((n) =>
    n.type === "text" ? [richTextToMarkup(n.content)] : [],
  );
  return [...cells, ...layers].join("\n");
}

describe.each(["en", "ru"] as const)("demo resources (%s)", (lang) => {
  const project = createDemoProject("Demo", lang);
  const assets = fakeAssets();
  addDemoResources(project, lang, assets);
  const text = DEMO_TEXT[lang];

  it("stays a valid project holding every stored file as an asset", () => {
    expect(() => ProjectSchema.parse(project)).not.toThrow();
    expect(project.assets).toHaveLength(assets.size);
    expect(project.fonts).toEqual([
      expect.objectContaining({
        family: DEMO_FONT,
        source: "upload",
        asset: assets.get(DEMO_FILES.font)!.id,
      }),
    ]);
  });

  it("defines every custom icon and keyword the texts use", () => {
    const texts = allText(project);
    const icons = new Set(project.icons.map((i) => i.code));
    for (const code of ["acorn", "paw"]) {
      expect(icons).toContain(code);
      expect(texts).toContain(`:${code}:`);
    }
    const used = [...texts.matchAll(/\{\{keyword:([^}]+)\}\}/g)].map((m) => m[1]!);
    expect(used.length).toBeGreaterThan(0);
    for (const name of used) expect(findKeyword(project, name)).toBeDefined();
  });

  it("defines each keyword once, with its name in both languages", () => {
    expect(project.keywords).toHaveLength(2);
    const volley = findKeyword(project, "Volley")!;
    expect(findKeyword(project, "Залп")).toBe(volley);
    expect(Object.keys(volley.reminder as object).sort()).toEqual(["en", "ru"]);
  });

  it("uses text, number and colour variables and the logo picture", () => {
    const types = Object.values(project.variables).map((v) => v.type);
    expect(new Set(types)).toEqual(new Set(["text", "color", "number"]));
    expect(allText(project)).toContain("{{edition}} · 1–{{players}}");
    const logo = nodes(project).find((n) => n.type === "image" && n.asset);
    expect(logo?.type === "image" && logo.asset).toBe(assets.get(DEMO_FILES.logo)!.id);
    const html = nodes(project).flatMap((n) => (n.type === "html" ? Object.values(n.vars) : []));
    expect(html).toContain("{{accent}}");
  });

  it("links the quest card to its stylesheet in the display font", () => {
    const markup = project.markups.find((m) => m.name === text.quests.kind)!;
    expect(markup.html).toContain('href="styles/quest.css"');
    expect(markup.html).not.toContain("<style>");
    const css = project.stylesheets.find((s) => s.name === "quest")!.css;
    expect(css).toContain(DEMO_FONT);
    expect(css).toContain("var(--accent)");
  });

  it("draws character portraits from an image column", () => {
    const table = project.tables.find((t) => t.name === text.sheets.name)!;
    const column = table.columns.find((c) => c.type === "image")!;
    expect(table.rows.map((r) => r.cells[column.id])).toEqual([
      assets.get(DEMO_FILES.ranger)!.id,
      assets.get(DEMO_FILES.druid)!.id,
    ]);
    const portrait = nodes(project).find(
      (n) =>
        n.type === "image" &&
        n.bind.asset?.kind === "template" &&
        n.bind.asset.template === `{{${column.name}}}`,
    );
    expect(portrait).toBeDefined();
  });

  it("names every layer in the project's language", () => {
    const names = project.templates.flatMap(layerNames);
    const english = names.filter((name) => /^[A-Za-z ]+$/.test(name) && name !== "HTML");
    if (lang === "ru") expect(english).toEqual([]);
  });
});
