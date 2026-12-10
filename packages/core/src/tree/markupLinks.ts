import type { Project } from "../model/project";
import { walk } from "../model/tree";
import type { ResourceRef } from "./resourceTree";

function linksTo(html: string, name: string): boolean {
  return [name, encodeURI(name)].some((n) => html.includes(`styles/${n}.css`));
}

/** Components with an html node that draws this markup. */
export function markupUsers(project: Project, markupId: string): ResourceRef[] {
  return project.components
    .filter((c) => {
      let uses = false;
      for (const side of [c.face, c.back]) {
        if (side) walk(side, (n) => !(uses ||= n.type === "html" && n.markup === markupId));
      }
      return uses;
    })
    .map((c) => ({ kind: "component", id: c.id }));
}

/** Markups that link this stylesheet by its file name. */
export function stylesheetUsers(project: Project, stylesheetId: string): ResourceRef[] {
  const sheet = project.stylesheets.find((s) => s.id === stylesheetId);
  if (!sheet) return [];
  return project.markups
    .filter((m) => linksTo(m.html, sheet.name))
    .map((m) => ({ kind: "markup", id: m.id }));
}

/** Points markup links at a renamed stylesheet. Mutates the project. */
export function relinkStylesheet(project: Project, from: string, to: string): void {
  for (const markup of project.markups) {
    for (const old of new Set([from, encodeURI(from)])) {
      markup.html = markup.html.split(`styles/${old}.css`).join(`styles/${encodeURI(to)}.css`);
    }
  }
}
