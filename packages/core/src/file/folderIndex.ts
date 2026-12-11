import { strFromU8 } from "fflate";
import type { Project, ResourceCategory } from "../model/project";
import type { ResourceKind, ResourceRef } from "../tree/resourceTree";
import {
  ASSET_DIR,
  ASSET_LIST_FILE,
  LIST_FILES,
  MANIFEST_FILE,
  RESOURCE_DIRS,
  TABLE_DIR,
  TEXT_DIRS,
  readJson,
  writeProjectFolder,
  type AssetEntry,
  type ProjectFiles,
} from "./folder";
import { decodeTextResource } from "./textResource";

/**
 * One file of a project folder and what it holds: a resource, a category kept
 * whole in one file (variables.json), or nothing to open (project.json).
 */
export interface ProjectFileEntry {
  path: string;
  ref?: ResourceRef;
  category?: ResourceCategory;
}

/** Folders whose files are one resource each, and that resource's kind. */
const DIR_KINDS: Readonly<Record<string, ResourceKind>> = {
  [RESOURCE_DIRS.templates]: "template",
  [RESOURCE_DIRS.decks]: "deck",
  [RESOURCE_DIRS.printProfiles]: "printProfile",
  [TABLE_DIR]: "table",
  [TEXT_DIRS.markups.dir]: "markup",
  [TEXT_DIRS.stylesheets.dir]: "stylesheet",
};

/** Files that hold a whole category. */
const FILE_CATEGORIES: Readonly<Record<string, ResourceCategory>> = {
  [LIST_FILES.variables]: "variables",
  [LIST_FILES.icons]: "icons",
  [LIST_FILES.keywords]: "keywords",
  [LIST_FILES.fonts]: "assets",
  [ASSET_LIST_FILE]: "assets",
};

/** Id written in a resource file: JSON field, or text file header. */
function fileId(files: ProjectFiles, path: string): string | undefined {
  if (path.endsWith(".json")) return (readJson(files, path) as { id?: string }).id;
  if (path.endsWith(".csv")) return fileId(files, path.replace(/\.csv$/, ".json"));
  const kind = path.endsWith(".html") ? "html" : "css";
  return decodeTextResource(kind, strFromU8(files.get(path)!)).meta?.id;
}

function describe(files: ProjectFiles, path: string): ProjectFileEntry {
  const slash = path.indexOf("/");
  const kind = slash > 0 ? DIR_KINDS[path.slice(0, slash)] : undefined;
  const id = kind && fileId(files, path);
  if (kind && id) return { path, ref: { kind, id } };
  const category = FILE_CATEGORIES[path];
  return category ? { path, category } : { path };
}

/**
 * The files the project's folder has, as it would be saved now: the same
 * names and layout as writeProjectFolder (docs/file-format.md).
 */
export function projectFileIndex(project: Project): ProjectFileEntry[] {
  return folderFileIndex(writeProjectFolder(project, new Map(), { name: "", version: "" }));
}

/** What each file of a folder written by writeProjectFolder holds. */
export function folderFileIndex(files: ProjectFiles): ProjectFileEntry[] {
  const assets = (readJson(files, ASSET_LIST_FILE) as AssetEntry[]).map((a): ProjectFileEntry => ({
    path: `${ASSET_DIR}/${a.file}`,
    ref: { kind: "asset", id: a.id },
  }));
  const listed = [...files.keys()].map((path) => describe(files, path));
  const manifest = listed.filter((f) => f.path === MANIFEST_FILE);
  return [...manifest, ...listed.filter((f) => f.path !== MANIFEST_FILE), ...assets];
}
