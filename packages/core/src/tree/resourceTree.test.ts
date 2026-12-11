import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { RESOURCE_CATEGORIES } from "../model/project";
import { addVariant } from "../data/variants";
import { htmlCardFixture } from "../test/htmlCard";
import { buildResourceTree, sectionOf, TREE_SECTIONS, type TreeNode } from "./resourceTree";

/** What a category holds: a section's own rows for its main category, else the category row's. */
function inCategory(tree: TreeNode[], category: string): TreeNode[] {
  const section = tree.find((n) => n.category === category);
  if (section) return section.children.filter((n) => n.category === undefined);
  return tree.flatMap((n) => n.children).find((n) => n.category === category)!.children;
}

describe("buildResourceTree", () => {
  it("has four sections that hold every category once", () => {
    const tree = buildResourceTree(createProject("Empty"));
    expect(tree.map((n) => n.section)).toEqual(["templates", "data", "build", "print"]);
    expect(tree.map((n) => n.category)).toEqual(["templates", "tables", "decks", "printProfiles"]);
    const rows = tree.flatMap((n) => n.children.filter((c) => c.category).map((c) => c.key));
    expect(rows).toEqual([
      "category:markups",
      "category:stylesheets",
      "category:variables",
      "category:icons",
      "category:keywords",
      "category:assets",
    ]);
    const placed = TREE_SECTIONS.flatMap((s) => [s.main, ...s.more]);
    expect([...placed].sort()).toEqual([...RESOURCE_CATEGORIES].sort());
    for (const { section, main, more } of TREE_SECTIONS)
      for (const category of [main, ...more]) expect(sectionOf(category)).toBe(section);
    expect(sectionOf("assets")).toBe("data");
    expect(sectionOf("decks")).toBe("build");
  });

  it("shows a deck with links to its template and table", () => {
    const project = createProject("Spells", "deck");
    const tree = buildResourceTree(project);
    const deck = inCategory(tree, "decks")[0]!;
    expect(deck.ref).toEqual({ kind: "deck", id: project.decks[0]!.id });
    expect(deck.children.map((c) => c.ref?.kind)).toEqual(["template", "table"]);
    expect(deck.children[0]!.key).not.toBe(inCategory(tree, "templates")[0]!.key);
    expect(inCategory(tree, "tables")[0]!.label).toBe(project.tables[0]!.name);
  });

  it("puts a section's main resources before its other categories", () => {
    const project = createProject("Spells", "deck");
    const data = buildResourceTree(project)[1]!;
    expect(data.children[0]!.ref?.kind).toBe("table");
    expect(data.children.at(-1)!.key).toBe("category:assets");
  });

  it("lists markups and stylesheets in their own categories", () => {
    const project = createProject("Html");
    const { markup } = htmlCardFixture(project);
    project.stylesheets.push({ id: "s1", name: "base", css: "", folder: undefined });
    const tree = buildResourceTree(project);
    const byCategory = (c: string) => inCategory(tree, c);
    expect(byCategory("markups").map((n) => n.ref)).toEqual([{ kind: "markup", id: markup.id }]);
    expect(byCategory("stylesheets").map((n) => n.label)).toEqual(["base"]);
  });

  it("nests variants under the template they extend", () => {
    const project = createProject("Spells", "deck");
    const base = project.templates[0]!;
    const rare = addVariant(project, base.id, "Rare")!;
    addVariant(project, rare.id, "Rare foil");
    const templates = inCategory(buildResourceTree(project), "templates");
    expect(templates.map((n) => n.label)).toEqual([base.name]);
    const variant = templates[0]!.children[0]!;
    expect(variant.label).toBe("Rare");
    expect(variant.children.map((n) => n.label)).toEqual(["Rare foil"]);
  });

  it("names variables, icons and keywords as they are written in text", () => {
    const project = createProject("Refs");
    project.variables.game = { type: "text", value: "Ashes" };
    project.icons.push({ code: "fire", asset: "a1" });
    project.keywords.push({ name: "Haste", names: {}, style: { bold: true } });
    const tree = buildResourceTree(project);
    const labels = (category: string) => inCategory(tree, category).map((c) => c.label);
    expect(labels("variables")).toEqual(["game"]);
    expect(labels("icons")).toEqual([":fire:"]);
    expect(labels("keywords")).toEqual(["Haste"]);
  });
});
