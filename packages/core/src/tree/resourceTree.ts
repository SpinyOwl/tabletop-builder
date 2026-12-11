import type { Project, ResourceCategory } from "../model/project";
import { resourceEntry } from "./resourceActions";

export type ResourceKind =
  | "deck"
  | "template"
  | "markup"
  | "stylesheet"
  | "table"
  | "variable"
  | "icon"
  | "keyword"
  | "asset"
  | "printProfile";

/** What a tree row points at. Variables, icons and keywords use their name as id. */
export interface ResourceRef {
  kind: ResourceKind;
  id: string;
}

export interface TreeNode {
  /** Unique within the tree; stable across renders. */
  key: string;
  label: string;
  /**
   * A category row, or a row for one resource. A section row carries its
   * main category: drops and new folders on it go there.
   */
  category?: ResourceCategory;
  /** Top-level section row. */
  section?: TreeSection;
  ref?: ResourceRef;
  /** Id of the user folder this row is. */
  folder?: string;
  children: TreeNode[];
}

const leaf = (kind: ResourceKind, id: string, label: string, key = `${kind}:${id}`): TreeNode => ({
  key,
  label,
  ref: { kind, id },
  children: [],
});

/** A deck with links to the template and table it is built from. */
function deckNode(project: Project, deck: Project["decks"][number]): TreeNode {
  const template = project.templates.find((c) => c.id === deck.template);
  const table = project.tables.find((t) => t.id === deck.table);
  const links = [
    template && leaf("template", template.id, template.name, `deck:${deck.id}/template`),
    table && leaf("table", table.id, table.name, `deck:${deck.id}/table`),
  ].filter((n): n is TreeNode => n !== undefined);
  return { ...leaf("deck", deck.id, deck.name), children: links };
}

/** Templates with their variants nested under the base they extend. */
function templateNodes(project: Project): TreeNode[] {
  const ids = new Set(project.templates.map((c) => c.id));
  const node = (c: Project["templates"][number], seen: Set<string>): TreeNode => ({
    ...leaf("template", c.id, c.name),
    children: project.templates
      .filter((v) => v.extends === c.id && !seen.has(v.id))
      .map((v) => node(v, new Set([...seen, v.id]))),
  });
  return project.templates
    .filter((c) => c.extends === undefined || !ids.has(c.extends) || c.extends === c.id)
    .map((c) => node(c, new Set([c.id])));
}

function categoryItems(project: Project, category: ResourceCategory): TreeNode[] {
  switch (category) {
    case "decks":
      return project.decks.map((d) => deckNode(project, d));
    case "templates":
      return templateNodes(project);
    case "markups":
      return project.markups.map((m) => leaf("markup", m.id, m.name));
    case "stylesheets":
      return project.stylesheets.map((s) => leaf("stylesheet", s.id, s.name));
    case "tables":
      return project.tables.map((t) => leaf("table", t.id, t.name));
    case "variables":
      return Object.keys(project.variables).map((name) => leaf("variable", name, name));
    case "icons":
      return project.icons.map((i) => leaf("icon", i.code, `:${i.code}:`));
    case "keywords":
      return project.keywords.map((k) => leaf("keyword", k.name, k.name));
    case "assets":
      return project.assets.map((a) => leaf("asset", a.id, a.name));
    case "printProfiles":
      return project.printProfiles.map((p) => leaf("printProfile", p.id, p.name));
  }
}

/** A category's folders (nested, with their resources) first, then loose resources. */
function nestInFolders(
  project: Project,
  category: ResourceCategory,
  items: TreeNode[],
): TreeNode[] {
  const folders = project.folders.filter((f) => f.category === category);
  const known = new Set(folders.map((f) => f.id));
  const placeOf = (folder: string | undefined) =>
    folder && known.has(folder) ? folder : undefined;
  const level = (parent: string | undefined): TreeNode[] => [
    ...folders
      .filter((f) => placeOf(f.parent) === parent)
      .map((f) => ({ key: `folder:${f.id}`, label: f.name, folder: f.id, children: level(f.id) })),
    ...items.filter((n) => placeOf(n.ref && resourceEntry(project, n.ref)?.folder) === parent),
  ];
  return level(undefined);
}

/** Top-level groups of the tree: what a game is drawn with, filled from, built into and printed by. */
export type TreeSection = "templates" | "data" | "build" | "print";

/**
 * Each section's main category, whose folders and resources sit right in the
 * section, then its other categories as rows of their own.
 */
export const TREE_SECTIONS: readonly {
  section: TreeSection;
  main: ResourceCategory;
  more: readonly ResourceCategory[];
}[] = [
  { section: "templates", main: "templates", more: ["markups", "stylesheets"] },
  { section: "data", main: "tables", more: ["variables", "icons", "keywords", "assets"] },
  { section: "build", main: "decks", more: [] },
  { section: "print", main: "printProfiles", more: [] },
];

const SECTION_OF = Object.fromEntries(
  TREE_SECTIONS.flatMap(({ section, main, more }) => [main, ...more].map((c) => [c, section])),
) as Record<ResourceCategory, TreeSection>;

/** The section a category belongs to. */
export function sectionOf(category: ResourceCategory): TreeSection {
  return SECTION_OF[category];
}

/** A category's folders and resources. */
function categoryChildren(project: Project, category: ResourceCategory): TreeNode[] {
  return nestInFolders(project, category, categoryItems(project, category));
}

function categoryNode(project: Project, category: ResourceCategory): TreeNode {
  return {
    key: `category:${category}`,
    label: category,
    category,
    children: categoryChildren(project, category),
  };
}

/** The project as a tree: four sections, each with its categories, folders and resources. */
export function buildResourceTree(project: Project): TreeNode[] {
  return TREE_SECTIONS.map(({ section, main, more }) => ({
    key: `section:${section}`,
    label: section,
    section,
    category: main,
    children: [
      ...categoryChildren(project, main),
      ...more.map((category) => categoryNode(project, category)),
    ],
  }));
}
