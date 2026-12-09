import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { createFolder, deleteFolder, moveFolder, moveToFolder, renameFolder } from "./folders";
import { buildResourceTree } from "./resourceTree";

function deckProject() {
  const project = createProject("Spells", "deck");
  return { project, component: { kind: "component" as const, id: project.components[0]!.id } };
}

const componentsOf = (project: ReturnType<typeof createProject>) =>
  buildResourceTree(project).find((n) => n.category === "components")!;

describe("folders", () => {
  it("shows folders before loose resources, nested, with their contents", () => {
    const { project, component } = deckProject();
    const cards = createFolder(project, "components", "Cards");
    const rare = createFolder(project, "components", "Rare", cards.id);
    moveToFolder(project, component, rare.id);
    const root = componentsOf(project).children;
    expect(root.map((n) => n.label)).toEqual(["Cards"]);
    const inner = root[0]!.children[0]!;
    expect(inner).toMatchObject({ key: `folder:${rare.id}`, folder: rare.id, label: "Rare" });
    expect(inner.children[0]?.ref).toEqual(component);
  });

  it("keeps a resource in a missing folder at the category root", () => {
    const { project, component } = deckProject();
    moveToFolder(project, component, "f_gone");
    expect(componentsOf(project).children[0]?.ref).toEqual(component);
  });

  it("renames, moves and refuses to move a folder into itself", () => {
    const { project } = deckProject();
    const a = createFolder(project, "components", "A");
    const b = createFolder(project, "components", "B", a.id);
    renameFolder(project, a.id, "Alpha");
    expect(moveFolder(project, a.id, b.id)).toBe(false);
    expect(moveFolder(project, b.id, undefined)).toBe(true);
    expect(project.folders).toEqual([
      { id: a.id, category: "components", name: "Alpha" },
      { id: b.id, category: "components", name: "B" },
    ]);
  });

  it("moves a deleted folder's contents up to its parent", () => {
    const { project, component } = deckProject();
    const outer = createFolder(project, "components", "Outer");
    const inner = createFolder(project, "components", "Inner", outer.id);
    const deepest = createFolder(project, "components", "Deepest", inner.id);
    moveToFolder(project, component, inner.id);
    deleteFolder(project, inner.id);
    expect(project.components[0]?.folder).toBe(outer.id);
    expect(project.folders.find((f) => f.id === deepest.id)?.parent).toBe(outer.id);
    deleteFolder(project, outer.id);
    expect(project.components[0]?.folder).toBeUndefined();
  });
});
