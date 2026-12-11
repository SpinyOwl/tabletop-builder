/**
 * Absolute paths come from the OS, so they may use "\" on Windows; paths
 * inside a project use "/". Windows accepts both, so joining uses "/".
 */
export function joinPath(root: string, relative: string): string {
  return `${root.replace(/[\\/]+$/, "")}/${relative}`;
}

/** Last part of a path: the file or folder name. */
export function baseName(path: string): string {
  return (
    path
      .replace(/[\\/]+$/, "")
      .split(/[\\/]/)
      .pop() ?? path
  );
}

/** Folder that holds `path`. */
export function parentPath(path: string): string {
  const trimmed = path.replace(/[\\/]+$/, "");
  return trimmed.slice(0, Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\")));
}

/** File name without its last extension. */
export function stemName(path: string): string {
  const name = baseName(path);
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}

export { mimeOf } from "../mime";
