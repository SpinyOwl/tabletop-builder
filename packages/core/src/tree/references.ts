import type { Component } from "../model/component";
import type { Project } from "../model/project";
import { walk } from "../model/tree";
import type { ResourceRef } from "./resourceTree";

/** A resource that points at one which no longer exists. */
export interface BrokenReference {
  kind: "brokenReference";
  from: ResourceRef;
  to: ResourceRef;
}

const broken = (from: ResourceRef, to: ResourceRef): BrokenReference => ({
  kind: "brokenReference",
  from,
  to,
});

/** Markup ids that html nodes of a component point at but the project lacks. */
function missingMarkups(project: Project, component: Component): Set<string> {
  const ids = new Set<string>();
  for (const side of [component.face, component.back]) {
    if (!side) continue;
    walk(side, (n) => {
      if (n.type === "html" && n.markup && !project.markups.some((m) => m.id === n.markup)) {
        ids.add(n.markup);
      }
    });
  }
  return ids;
}

/** Decks without their template or table, variants of a deleted base, shared backs that are gone, html blocks without markup, icons without a file. */
export function brokenReferences(project: Project): BrokenReference[] {
  const has = (list: readonly { id: string }[], id: string) => list.some((x) => x.id === id);
  const out: BrokenReference[] = [];
  for (const deck of project.decks) {
    const from: ResourceRef = { kind: "deck", id: deck.id };
    if (!has(project.components, deck.template)) {
      out.push(broken(from, { kind: "component", id: deck.template }));
    }
    if (!has(project.tables, deck.table)) out.push(broken(from, { kind: "table", id: deck.table }));
  }
  for (const c of project.components) {
    if (c.extends && !has(project.components, c.extends)) {
      out.push(broken({ kind: "component", id: c.id }, { kind: "component", id: c.extends }));
    }
    if (c.sharedBack && !has(project.components, c.sharedBack)) {
      out.push(broken({ kind: "component", id: c.id }, { kind: "component", id: c.sharedBack }));
    }
    for (const markup of missingMarkups(project, c)) {
      out.push(broken({ kind: "component", id: c.id }, { kind: "markup", id: markup }));
    }
  }
  for (const icon of project.icons) {
    if (!has(project.assets, icon.asset)) {
      out.push(broken({ kind: "icon", id: icon.code }, { kind: "asset", id: icon.asset }));
    }
  }
  return out;
}
