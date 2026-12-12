import { newId } from "../model/factory";
import { nextNumberedName } from "../model/tree";
import type { Project } from "../model/project";
import { markupUsers, relinkStylesheet, stylesheetUsers } from "./markupLinks";
import type { ResourceKind, ResourceRef } from "./resourceTree";

/** Kinds kept as lists of `{ id, name }` entries, with their list and id prefix. */
const NAMED = {
  template: { list: "templates", prefix: "c" },
  markup: { list: "markups", prefix: "mk" },
  stylesheet: { list: "stylesheets", prefix: "css" },
  deck: { list: "decks", prefix: "d" },
  table: { list: "tables", prefix: "t" },
  asset: { list: "assets", prefix: "a" },
  printProfile: { list: "printProfiles", prefix: "pp" },
} as const;
type NamedKind = keyof typeof NAMED;

const isNamed = (kind: ResourceKind): kind is NamedKind => kind in NAMED;

function namedList(
  project: Project,
  kind: NamedKind,
): { id: string; name: string; folder?: string | undefined }[] {
  return project[NAMED[kind].list];
}

/** The stored entry of a resource, e.g. to read or set its folder. */
export function resourceEntry(
  project: Project,
  ref: ResourceRef,
): { folder?: string | undefined } | undefined {
  if (isNamed(ref.kind)) return namedList(project, ref.kind).find((x) => x.id === ref.id);
  if (ref.kind === "variable") return project.variables[ref.id];
  if (ref.kind === "icon") return project.icons.find((i) => i.code === ref.id);
  return project.keywords.find((k) => k.name === ref.id);
}

/** Gives a resource a new name (a new code for icons). Mutates the project. */
export function renameResource(project: Project, ref: ResourceRef, name: string): void {
  if (isNamed(ref.kind)) {
    const item = namedList(project, ref.kind).find((x) => x.id === ref.id);
    if (item && ref.kind === "stylesheet") relinkStylesheet(project, item.name, name);
    if (item) item.name = name;
  } else if (ref.kind === "variable") {
    project.variables = Object.fromEntries(
      Object.entries(project.variables).map(([key, v]) => [key === ref.id ? name : key, v]),
    );
  } else if (ref.kind === "icon") {
    const icon = project.icons.find((i) => i.code === ref.id);
    if (icon) icon.code = name;
  } else {
    const keyword = project.keywords.find((k) => k.name === ref.id);
    if (keyword) keyword.name = name;
  }
}

/** Copies a resource next to the original under the next free numbered name. */
export function duplicateResource(project: Project, ref: ResourceRef): ResourceRef | undefined {
  if (!isNamed(ref.kind)) return undefined;
  const list = namedList(project, ref.kind);
  const index = list.findIndex((x) => x.id === ref.id);
  if (index < 0) return undefined;
  const source = list[index]!;
  const name = nextNumberedName(source.name, new Set(list.map((x) => x.name)));
  const copy = {
    ...(JSON.parse(JSON.stringify(source)) as object),
    id: newId(NAMED[ref.kind].prefix),
    name,
  };
  list.splice(index + 1, 0, copy);
  return { kind: ref.kind, id: copy.id };
}

/** Removes a resource from the project. Mutates the project. */
export function deleteResource(project: Project, ref: ResourceRef): void {
  if (isNamed(ref.kind)) {
    const list = namedList(project, ref.kind);
    const index = list.findIndex((x) => x.id === ref.id);
    if (index >= 0) list.splice(index, 1);
    // A font face without its file can't be drawn or exported.
    if (ref.kind === "asset") project.fonts = project.fonts.filter((f) => f.asset !== ref.id);
  } else if (ref.kind === "variable") {
    project.variables = Object.fromEntries(
      Object.entries(project.variables).filter(([key]) => key !== ref.id),
    );
  } else if (ref.kind === "icon") {
    project.icons = project.icons.filter((i) => i.code !== ref.id);
  } else {
    project.keywords = project.keywords.filter((k) => k.name !== ref.id);
  }
}

/** Resources that point at this one by id: decks, variants, icons. */
export function findUsages(project: Project, ref: ResourceRef): ResourceRef[] {
  const decks = (uses: (deck: Project["decks"][number]) => boolean): ResourceRef[] =>
    project.decks.filter(uses).map((d) => ({ kind: "deck", id: d.id }));
  switch (ref.kind) {
    case "template":
      return [
        ...decks((d) => d.template === ref.id),
        ...project.templates
          .filter((c) => c.extends === ref.id)
          .map((c): ResourceRef => ({ kind: "template", id: c.id })),
      ];
    case "table":
      return decks((d) => d.table === ref.id);
    case "markup":
      return markupUsers(project, ref.id);
    case "stylesheet":
      return stylesheetUsers(project, ref.id);
    case "asset":
      return project.icons
        .filter((i) => i.asset === ref.id)
        .map((i): ResourceRef => ({ kind: "icon", id: i.code }));
    default:
      return [];
  }
}

/** Text that refers to the resource where it is used: `{{var}}`, `:icon:`, or its id. */
export function referenceText(ref: ResourceRef): string {
  if (ref.kind === "variable") return `{{${ref.id}}}`;
  if (ref.kind === "icon") return `:${ref.id}:`;
  if (ref.kind === "keyword") return `{{keyword:${ref.id}}}`;
  return ref.id;
}
