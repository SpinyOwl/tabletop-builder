import type { ProjectFiles } from "@ttb/core";
import type { FolderAccess, FolderRef } from "../index";
import type { DesktopApi, DesktopFs } from "./api";
import { baseName, joinPath, parentPath } from "./paths";

const isHidden = (name: string) => name.startsWith(".");

/** A folder by its absolute path: the path is the id, so nothing needs keeping. */
export function folderRef(path: string): FolderRef {
  return { id: path, name: baseName(path) };
}

/** Reads every file under `dir`, keyed by its path below the root, skipping hidden entries. */
async function readTree(fs: DesktopFs, dir: string, out: ProjectFiles, prefix = "") {
  for (const entry of await fs.readDir(dir)) {
    if (isHidden(entry.name)) continue;
    const path = prefix + entry.name;
    const absolute = joinPath(dir, entry.name);
    if (entry.isDirectory) await readTree(fs, absolute, out, `${path}/`);
    else out.set(path, await fs.readFile(absolute));
  }
  return out;
}

async function removeIfPresent(fs: DesktopFs, path: string) {
  if (await fs.exists(path)) await fs.remove(path);
}

/**
 * Project folders by absolute path. The fs plugin only reaches folders the
 * user picked in a dialog (remembered between runs by the persisted scope).
 */
export function createDesktopFolders({ fs, dialog }: DesktopApi): FolderAccess {
  return {
    async pick() {
      const path = await dialog.open({ directory: true });
      return typeof path === "string" ? folderRef(path) : undefined;
    },
    async ensureAccess(folder) {
      try {
        return await fs.exists(folder.id);
      } catch {
        // Outside the allowed scope, e.g. a folder whose access was revoked.
        return false;
      }
    },
    async read(folder) {
      return readTree(fs, folder.id, new Map());
    },
    async write(folder, changes) {
      // Removing first keeps a case-only rename working on case-insensitive disks.
      for (const path of changes.remove) await removeIfPresent(fs, joinPath(folder.id, path));
      for (const [path, data] of changes.write) {
        const absolute = joinPath(folder.id, path);
        await fs.mkdir(parentPath(absolute), { recursive: true });
        await fs.writeFile(absolute, data);
      }
    },
    async forget() {
      // Nothing is kept per folder: the path is the reference.
    },
  };
}
