import { componentType, type ComponentType } from "../model/componentType";
import { RESOURCE_CATEGORIES, type Project, type ResourceCategory } from "../model/project";
import { resourceEntry } from "./resourceActions";

export type ResourceKind =
  | "deck"
  | "component"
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
  /** A category row, or a row for one resource. */
  category?: ResourceCategory;
  ref?: ResourceRef;
  /** Id of the user folder this row is. */
  folder?: string;
  /** Components grouped by type: the type this row gathers. */
  componentType?: ComponentType;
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

/** Components with their variants nested under the base they extend. */
function componentNodes(project: Project): TreeNode[] {
  const ids = new Set(project.components.map((c) => c.id));
  const node = (c: Project["components"][number], seen: Set<string>): TreeNode => ({
    ...leaf("component", c.id, c.name),
    children: project.components
      .filter((v) => v.extends === c.id && !seen.has(v.id))
      .map((v) => node(v, new Set([...seen, v.id]))),
  });
  return project.components
    .filter((c) => c.extends === undefined || !ids.has(c.extends) || c.extends === c.id)
    .map((c) => node(c, new Set([c.id])));
}

function categoryItems(project: Project, category: ResourceCategory): TreeNode[] {
  switch (category) {
    case "decks":
      return project.decks.map((d) => deckNode(project, d));
    case "components":
      return componentNodes(project);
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

/** Order of type groups: cards first, then the bigger and the odder things. */
export const COMPONENT_TYPE_ORDER: readonly ComponentType[] = [
  "card",
  "htmlCard",
  "character",
  "sheet",
  "token",
  "standee",
  "board",
  "track",
  "box",
];

/** Folders left with no resources in them (after grouping) are dropped. */
function withoutEmptyFolders(nodes: TreeNode[]): TreeNode[] {
  return nodes.flatMap((node) => {
    if (node.folder === undefined) return [node];
    const children = withoutEmptyFolders(node.children);
    return children.length > 0 ? [{ ...node, children }] : [];
  });
}

/** One row per component type in use, each with that type's folders and components. */
function typeGroups(project: Project, items: TreeNode[]): TreeNode[] {
  const types = new Map(project.components.map((c) => [c.id, componentType(c)]));
  return COMPONENT_TYPE_ORDER.flatMap((type) => {
    const ofType = items.filter((n) => n.ref && types.get(n.ref.id) === type);
    if (ofType.length === 0) return [];
    const children = withoutEmptyFolders(nestInFolders(project, "components", ofType));
    return [{ key: `type:${type}`, label: type, componentType: type, children }];
  });
}

export interface TreeOptions {
  /** Components sit under a row per type instead of straight in their category. */
  groupComponentsByType?: boolean;
}

/** The project as a tree: every category, each with its folders and resources. */
export function buildResourceTree(project: Project, options: TreeOptions = {}): TreeNode[] {
  return RESOURCE_CATEGORIES.map((category) => {
    const items = categoryItems(project, category);
    const grouped = category === "components" && options.groupComponentsByType;
    return {
      key: `category:${category}`,
      label: category,
      category,
      children: grouped ? typeGroups(project, items) : nestInFolders(project, category, items),
    };
  });
}
