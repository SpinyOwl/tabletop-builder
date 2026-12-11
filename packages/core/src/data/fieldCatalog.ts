import type { Project } from "../model/project";
import { walk } from "../model/tree";
import { SYSTEM_FIELDS } from "./cardFields";
import { keywordNames } from "./keywords";

export type FieldKind = "column" | "variable" | "system" | "keyword" | "icon" | "cssVar";

/** A name a template can refer to, for completion in code editors. */
export interface FieldEntry {
  kind: FieldKind;
  name: string;
  /** Where the name comes from: a table, a node, a project resource. */
  detail: string;
}

function columns(project: Project): FieldEntry[] {
  return project.tables.flatMap((t) =>
    t.columns.map((c) => ({ kind: "column" as const, name: c.name, detail: t.name })),
  );
}

function cssVars(project: Project): FieldEntry[] {
  const out: FieldEntry[] = [];
  for (const component of project.components) {
    for (const side of [component.face, component.back]) {
      if (!side) continue;
      walk(side, (n) => {
        if (n.type !== "html") return;
        for (const name of Object.keys(n.vars)) {
          out.push({ kind: "cssVar", name, detail: component.name });
        }
      });
    }
  }
  return out;
}

function unique(entries: FieldEntry[]): FieldEntry[] {
  const seen = new Set<string>();
  return entries.filter((e) => {
    const key = `${e.kind}:${e.name}`;
    return !seen.has(key) && seen.add(key);
  });
}

/** Everything {{…}}, :icon: and var(--…) can name in this project. */
export function fieldCatalog(project: Project): FieldEntry[] {
  return unique([
    ...columns(project),
    ...Object.keys(project.variables).map((name) => ({
      kind: "variable" as const,
      name,
      detail: "project",
    })),
    ...SYSTEM_FIELDS.map((name) => ({ kind: "system" as const, name, detail: "system" })),
    ...project.keywords.flatMap((k) =>
      keywordNames(k).map((name) => ({ kind: "keyword" as const, name, detail: "keyword" })),
    ),
    ...project.icons.map((i) => ({ kind: "icon" as const, name: i.code, detail: "icon" })),
    ...cssVars(project),
  ]);
}
