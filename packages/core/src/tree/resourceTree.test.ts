import { describe, expect, it } from "vitest";
import { createComponent, createProject } from "../model/factory";
import { RESOURCE_CATEGORIES } from "../model/project";
import { addVariant } from "../data/variants";
import { htmlCardFixture } from "../test/htmlCard";
import { createFolder, moveToFolder } from "./folders";
import { buildResourceTree } from "./resourceTree";

describe("buildResourceTree", () => {
  it("lists every category in a fixed order, empty ones too", () => {
    const tree = buildResourceTree(createProject("Empty"));
    expect(tree.map((n) => n.category)).toEqual([...RESOURCE_CATEGORIES]);
    const filled = tree.filter((n) => n.children.length > 0).map((n) => n.category);
    expect(filled).toEqual(["printProfiles"]);
  });

  it("shows a deck with links to its template and table", () => {
    const project = createProject("Spells", "deck");
    const [decks, components, , , tables] = buildResourceTree(project);
    const deck = decks!.children[0]!;
    expect(deck.ref).toEqual({ kind: "deck", id: project.decks[0]!.id });
    expect(deck.children.map((c) => c.ref?.kind)).toEqual(["component", "table"]);
    expect(deck.children[0]!.key).not.toBe(components!.children[0]!.key);
    expect(tables!.children[0]!.label).toBe(project.tables[0]!.name);
  });

  it("lists markups and stylesheets in their own categories", () => {
    const project = createProject("Html");
    const { markup } = htmlCardFixture(project);
    project.stylesheets.push({ id: "s1", name: "base", css: "", folder: undefined });
    const tree = buildResourceTree(project);
    const byCategory = (c: string) => tree.find((n) => n.category === c)!.children;
    expect(byCategory("markups").map((n) => n.ref)).toEqual([{ kind: "markup", id: markup.id }]);
    expect(byCategory("stylesheets").map((n) => n.label)).toEqual(["base"]);
  });

  it("nests variants under the component they extend", () => {
    const project = createProject("Spells", "deck");
    const base = project.components[0]!;
    const rare = addVariant(project, base.id, "Rare")!;
    addVariant(project, rare.id, "Rare foil");
    const components = buildResourceTree(project)[1]!;
    expect(components.children.map((n) => n.label)).toEqual([base.name]);
    const variant = components.children[0]!.children[0]!;
    expect(variant.label).toBe("Rare");
    expect(variant.children.map((n) => n.label)).toEqual(["Rare foil"]);
  });

  it("names variables, icons and keywords as they are written in text", () => {
    const project = createProject("Refs");
    project.variables.game = { type: "text", value: "Ashes" };
    project.icons.push({ code: "fire", asset: "a1" });
    project.keywords.push({ name: "Haste", names: {}, style: { bold: true } });
    const tree = buildResourceTree(project);
    const labels = (category: string) =>
      tree.find((n) => n.category === category)!.children.map((c) => c.label);
    expect(labels("variables")).toEqual(["game"]);
    expect(labels("icons")).toEqual([":fire:"]);
    expect(labels("keywords")).toEqual(["Haste"]);
  });
});

describe("components grouped by type", () => {
  const grouped = (project: ReturnType<typeof createProject>) =>
    buildResourceTree(project, { groupComponentsByType: true })[1]!.children;

  it("puts components under a row per type in use, in a fixed order", () => {
    const project = createProject("Mixed", "deck");
    project.components.push(
      createComponent("board", { name: "Map" }),
      createComponent("token", { name: "Coin" }),
    );
    const groups = grouped(project);
    expect(groups.map((g) => g.componentType)).toEqual(["card", "token", "board"]);
    expect(groups.map((g) => g.key)).toEqual(["type:card", "type:token", "type:board"]);
    expect(groups[2]!.children.map((c) => c.label)).toEqual(["Map"]);
  });

  it("keeps variants under their base and folders that hold the type", () => {
    const project = createProject("Folders", "deck");
    const card = project.components[0]!;
    addVariant(project, card.id, "Legend");
    const coin = createComponent("token", { name: "Coin" });
    project.components.push(coin);
    const folder = createFolder(project, "components", "Bits");
    moveToFolder(project, { kind: "component", id: coin.id }, folder.id);
    const [cards, tokens] = grouped(project);
    expect(cards!.children.map((c) => c.label)).toEqual([card.name]);
    expect(cards!.children[0]!.children).toHaveLength(1);
    expect(tokens!.children[0]!).toMatchObject({ folder: folder.id, label: "Bits" });
    expect(tokens!.children[0]!.children.map((c) => c.label)).toEqual(["Coin"]);
  });

  it("leaves other categories and the ungrouped tree as they were", () => {
    const project = createProject("Same", "deck");
    const plain = buildResourceTree(project);
    const tree = buildResourceTree(project, { groupComponentsByType: true });
    expect(tree[0]).toEqual(plain[0]);
    expect(plain[1]!.children[0]!.ref?.kind).toBe("component");
  });
});
