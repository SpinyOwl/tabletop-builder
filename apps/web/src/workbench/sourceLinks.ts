import type { Project } from "@ttb/core";
import { editorPathOfFile, savedFolder, sourcePathOf } from "./sourceFiles";

/** A stretch of a file's text that names another resource, and the tab that shows it. */
export interface SourceLink {
  start: number;
  end: number;
  /** Tab path to open: the resource's own file, else its editor. */
  target: string;
}

// The id map depends only on the project object, which each edit replaces.
const targetsByProject = new WeakMap<Project, ReadonlyMap<string, string>>();

/** Resource and table column ids → the tab that shows their file. */
function linkTargets(project: Project): ReadonlyMap<string, string> {
  let targets = targetsByProject.get(project);
  if (targets) return targets;
  const map = new Map<string, string>();
  for (const entry of savedFolder(project).index) {
    const target = sourcePathOf(entry) ?? editorPathOfFile(entry);
    // A table's .json comes before its .csv: ids lead to the settings, which hold the columns.
    if (entry.ref && target !== undefined && !map.has(entry.ref.id)) map.set(entry.ref.id, target);
  }
  for (const table of project.tables) {
    const target = map.get(table.id);
    if (target !== undefined) for (const column of table.columns) map.set(column.id, target);
  }
  targets = map;
  targetsByProject.set(project, targets);
  return targets;
}

const QUOTED = /"((?:[^"\\]|\\.)*)"/g;

/**
 * Quoted ids in a JSON file that name another resource (a deck's template, a
 * layer's stylesheet, a binding's column…). Links to the file itself are left out.
 */
export function sourceLinks(project: Project, text: string, ownPath: string): SourceLink[] {
  const targets = linkTargets(project);
  const links: SourceLink[] = [];
  for (const match of text.matchAll(QUOTED)) {
    const target = targets.get(match[1]!);
    if (target === undefined || target === ownPath) continue;
    // The link covers the id, not its quotes.
    const start = match.index + 1;
    links.push({ start, end: start + match[1]!.length, target });
  }
  return links;
}
