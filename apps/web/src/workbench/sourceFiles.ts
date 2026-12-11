import {
  ASSET_DIR,
  folderFileIndex,
  MANIFEST_FILE,
  writeProjectFolder,
  type Project,
  type ProjectFileEntry,
  type ProjectFiles,
} from "@ttb/core";
import { GENERATOR } from "../state/files";
import { extensionOf } from "./fileNodes";
import {
  categoryTabPath,
  editorPath,
  isSourcePath,
  OTHER_FILE,
  resourceAt,
  SOURCE_PREFIX,
} from "./tabs";

/** Tab path showing a file's text; assets are binary and have none. */
export function sourcePathOf(entry: ProjectFileEntry): string | undefined {
  if (entry.path.startsWith(`${ASSET_DIR}/`)) return undefined;
  const editor = entry.ref && editorPath(entry.ref);
  // Keyed by the resource id, so the tab survives a rename of the file.
  if (editor && resourceAt(editor)) return `${SOURCE_PREFIX}${editor}.${extensionOf(entry.path)}`;
  return `${OTHER_FILE}${entry.path}`;
}

/** Work-area path a file opens: its resource's editor, its category's tab or the overview. */
export function editorPathOfFile(entry: ProjectFileEntry): string | undefined {
  if (entry.ref) return editorPath(entry.ref);
  return categoryTabPath(entry.category) ?? (entry.path === MANIFEST_FILE ? "" : undefined);
}

interface SavedFolder {
  index: readonly ProjectFileEntry[];
  files: ProjectFiles;
}

// A project is immutable: each edit makes a new object, so its files are written once.
const folders = new WeakMap<Project, SavedFolder>();

/** The project's folder as it is saved now: its files and what each one holds. */
export function savedFolder(project: Project): SavedFolder {
  let folder = folders.get(project);
  if (!folder) {
    const files = writeProjectFolder(project, new Map(), GENERATOR);
    folder = { index: folderFileIndex(files), files };
    folders.set(project, folder);
  }
  return folder;
}

/** A file shown in a source tab. */
export interface SourceFile {
  entry: ProjectFileEntry;
  /** The file's text, byte for byte as it is saved. */
  text: string;
  /** Every file of the same resource (a table's .json and .csv), this one included. */
  siblings: readonly ProjectFileEntry[];
}

const sameResource = (a: ProjectFileEntry, b: ProjectFileEntry) =>
  a === b || (!!a.ref && a.ref.kind === b.ref?.kind && a.ref.id === b.ref.id);

/** The file a source tab shows, or undefined when it is gone. */
export function sourceFileAt(project: Project, path: string): SourceFile | undefined {
  if (!isSourcePath(path)) return undefined;
  const { index, files } = savedFolder(project);
  const entry = index.find((e) => sourcePathOf(e) === path);
  const bytes = entry && files.get(entry.path);
  if (!entry || !bytes) return undefined;
  const text = new TextDecoder().decode(bytes);
  return { entry, text, siblings: index.filter((e) => sameResource(entry, e)) };
}

/**
 * The other side of a tab: the file behind an editor, or the editor of a
 * file; undefined when there is none.
 */
export function counterpartPath(project: Project, path: string): string | undefined {
  if (isSourcePath(path)) {
    const entry = sourceFileAt(project, path)?.entry;
    return entry && editorPathOfFile(entry);
  }
  const entry = savedFolder(project).index.find((e) => editorPathOfFile(e) === path);
  return entry && sourcePathOf(entry);
}

/** Monaco language of a file, by its extension. */
export function sourceLanguage(path: string): "json" | "html" | "css" | "plaintext" {
  const extension = extensionOf(path);
  return extension === "json" || extension === "html" || extension === "css"
    ? extension
    : "plaintext";
}
