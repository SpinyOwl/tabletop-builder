import type { ProjectFiles } from "@ttb/core";
import type { FolderAccess, FolderRef } from "./index";

/** Folders kept in memory; every pick makes a new empty one. */
export function createMemoryFolders(): FolderAccess {
  const folders = new Map<string, ProjectFiles>();
  const files = (folder: FolderRef) => {
    const found = folders.get(folder.id);
    if (!found) throw new Error(`Folder ${folder.id} is not known`);
    return found;
  };
  return {
    async pick() {
      const id = `folder-${folders.size + 1}`;
      folders.set(id, new Map());
      return { id, name: id };
    },
    async ensureAccess(folder) {
      return folders.has(folder.id);
    },
    async read(folder) {
      return new Map(files(folder));
    },
    async write(folder, changes) {
      const target = files(folder);
      for (const path of changes.remove) target.delete(path);
      for (const [path, data] of changes.write) target.set(path, data);
    },
    async forget(folder) {
      folders.delete(folder.id);
    },
  };
}
