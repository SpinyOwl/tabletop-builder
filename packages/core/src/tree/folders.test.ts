import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { createFolder, deleteFolder, moveFolder, moveToFolder, renameFolder } from "./folders";
import { buildResourceTree } from "./resourceTree";

function deckProject() {
  const project = createProject("Spells", "deck");
  return { project, template: { kind: "template" as const, id: project.templates[0]!.id } };
}

/** The Templates section, without its markup and stylesheet category rows. */
function templatesOf(project: ReturnType<typeof createProject>) {
  const section = buildResourceTree(project).find((n) => n.section === "templates")!;
  return { ...section, children: section.children.filter((n) => n.category === undefined) };
}

describe("folders", () => {
  it("shows folders before loose resources, nested, with their contents", () => {
    const { project, template } = deckProject();
    const cards = createFolder(project, "templates", "Cards");
    const rare = createFolder(project, "templates", "Rare", cards.id);
    moveToFolder(project, template, rare.id);
    const root = templatesOf(project).children;
    expect(root.map((n) => n.label)).toEqual(["Cards"]);
    const inner = root[0]!.children[0]!;
    expect(inner).toMatchObject({ key: `folder:${rare.id}`, folder: rare.id, label: "Rare" });
    expect(inner.children[0]?.ref).toEqual(template);
  });

  it("keeps a resource in a missing folder at the category root", () => {
    const { project, template } = deckProject();
    moveToFolder(project, template, "f_gone");
    expect(templatesOf(project).children[0]?.ref).toEqual(template);
  });

  it("renames, moves and refuses to move a folder into itself", () => {
    const { project } = deckProject();
    const a = createFolder(project, "templates", "A");
    const b = createFolder(project, "templates", "B", a.id);
    renameFolder(project, a.id, "Alpha");
    expect(moveFolder(project, a.id, b.id)).toBe(false);
    expect(moveFolder(project, b.id, undefined)).toBe(true);
    expect(project.folders).toEqual([
      { id: a.id, category: "templates", name: "Alpha" },
      { id: b.id, category: "templates", name: "B" },
    ]);
  });

  it("moves a deleted folder's contents up to its parent", () => {
    const { project, template } = deckProject();
    const outer = createFolder(project, "templates", "Outer");
    const inner = createFolder(project, "templates", "Inner", outer.id);
    const deepest = createFolder(project, "templates", "Deepest", inner.id);
    moveToFolder(project, template, inner.id);
    deleteFolder(project, inner.id);
    expect(project.templates[0]?.folder).toBe(outer.id);
    expect(project.folders.find((f) => f.id === deepest.id)?.parent).toBe(outer.id);
    deleteFolder(project, outer.id);
    expect(project.templates[0]?.folder).toBeUndefined();
  });
});
