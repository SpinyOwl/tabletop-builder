import type { ProjectFileEntry } from "@ttb/core";
import {
  File,
  FileBraces,
  FileCode,
  FileImage,
  FileSpreadsheet,
  type LucideIcon,
} from "lucide-react";

/** A row of the Files view: a folder, or a file and what it holds. */
export interface FileNode {
  key: string;
  label: string;
  entry?: ProjectFileEntry;
  children: FileNode[];
}

const MANIFEST = "project.json";

/** Folders first, then files; project.json leads the files; names in A–Z order. */
function compare(a: FileNode, b: FileNode): number {
  const rank = (n: FileNode) => (n.entry ? (n.label === MANIFEST ? 1 : 2) : 0);
  return rank(a) - rank(b) || a.label.localeCompare(b.label);
}

/** The folder's files as a tree of folders and files, the way a file manager shows them. */
export function fileNodes(entries: readonly ProjectFileEntry[]): FileNode[] {
  const root: FileNode[] = [];
  const dirs = new Map<string, FileNode>();
  for (const entry of entries) {
    const parts = entry.path.split("/");
    let level = root;
    parts.slice(0, -1).forEach((name, i) => {
      const path = parts.slice(0, i + 1).join("/");
      let dir = dirs.get(path);
      if (!dir) {
        dir = { key: `dir:${path}`, label: name, children: [] };
        dirs.set(path, dir);
        level.push(dir);
      }
      level = dir.children;
    });
    level.push({ key: `file:${entry.path}`, label: parts.at(-1)!, entry, children: [] });
  }
  const sort = (nodes: FileNode[]): FileNode[] =>
    nodes.sort(compare).map((n) => ({ ...n, children: sort(n.children) }));
  return sort(root);
}

const ICONS: Readonly<Record<string, LucideIcon>> = {
  json: FileBraces,
  csv: FileSpreadsheet,
  html: FileCode,
  css: FileCode,
  png: FileImage,
  jpg: FileImage,
  jpeg: FileImage,
  webp: FileImage,
  svg: FileImage,
  gif: FileImage,
};

/** A file's extension in lower case, without the dot. */
export const extensionOf = (name: string) => name.slice(name.lastIndexOf(".") + 1).toLowerCase();

/** Icon of a file by its extension. */
export function fileIcon(name: string): LucideIcon {
  return ICONS[extensionOf(name)] ?? File;
}
