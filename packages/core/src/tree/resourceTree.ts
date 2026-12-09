import { RESOURCE_CATEGORIES, type Project, type ResourceCategory } from "../model/project";

export type ResourceKind =
  "deck" | "component" | "table" | "variable" | "icon" | "keyword" | "asset" | "printProfile";

/** What a tree row points at. Variables, icons and keywords use their name as id. */
export interface ResourceRef {
  kind: ResourceKind;
  id: string;
}

export interface TreeNode {
  /** Unique within the tree; stable across renders. */
  key: string;
  label: string;
  /** A category row, or a row for one resource. */
  category?: ResourceCategory;
  ref?: ResourceRef;
  children: TreeNode[];
}

const leaf = (kind: ResourceKind, id: string, label: string, key = `${kind}:${id}`): TreeNode => ({
  key,
  label,
  ref: { kind, id },
  children: [],
});

/** A deck with links to the component and table it is built from. */
function deckNode(project: Project, deck: Project["decks"][number]): TreeNode {
  const template = project.components.find((c) => c.id === deck.template);
  const table = project.tables.find((t) => t.id === deck.table);
  const links = [
    template && leaf("component", template.id, template.name, `deck:${deck.id}/template`),
    table && leaf("table", table.id, table.name, `deck:${deck.id}/table`),
  ].filter((n): n is TreeNode => n !== undefined);
  return { ...leaf("deck", deck.id, deck.name), children: links };
}

function categoryItems(project: Project, category: ResourceCategory): TreeNode[] {
  switch (category) {
    case "decks":
      return project.decks.map((d) => deckNode(project, d));
    case "components":
      return project.components.map((c) => leaf("component", c.id, c.name));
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

/** The project as a tree: every category, each with its resources. */
export function buildResourceTree(project: Project): TreeNode[] {
  return RESOURCE_CATEGORIES.map((category) => ({
    key: `category:${category}`,
    label: category,
    category,
    children: categoryItems(project, category),
  }));
}
