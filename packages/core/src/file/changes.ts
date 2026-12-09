import type { ProjectFiles } from "./folder";

/** What to do to a folder to turn one set of files into another. */
export interface FileChanges {
  /** Files to create or replace. */
  write: ProjectFiles;
  /** Paths to delete. */
  remove: string[];
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

/** Files that are new or differ in `after`, and paths of `before` that `after` lacks. */
export function diffFiles(before: ProjectFiles, after: ProjectFiles): FileChanges {
  const write: ProjectFiles = new Map();
  for (const [path, bytes] of after) {
    const old = before.get(path);
    if (!old || !sameBytes(old, bytes)) write.set(path, bytes);
  }
  const remove = [...before.keys()].filter((path) => !after.has(path));
  return { write, remove };
}
