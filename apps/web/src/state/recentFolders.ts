import type { FolderRef } from "@ttb/platform";

/** A project folder opened lately, newest first in the list. */
export interface RecentFolder {
  folder: FolderRef;
  projectId: string;
  /** Project name when it was last opened. */
  name: string;
  openedAt: string;
}

export interface RecentFolders {
  list(): RecentFolder[];
  /** Puts the folder first, with the project's current name. */
  touch(entry: Omit<RecentFolder, "openedAt">): void;
  remove(folderId: string): void;
}

const STORAGE_KEY = "ttb.recentFolders";
const LIMIT = 12;

/** Recent folders kept in localStorage: UI state of this app, not part of any project. */
export function localRecentFolders(
  storage: Storage = localStorage,
  now = () => new Date().toISOString(),
): RecentFolders {
  const list = (): RecentFolder[] =>
    JSON.parse(storage.getItem(STORAGE_KEY) ?? "[]") as RecentFolder[];
  const write = (entries: RecentFolder[]) =>
    storage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, LIMIT)));
  const others = (folderId: string) => list().filter((e) => e.folder.id !== folderId);
  return {
    list,
    touch(entry) {
      write([{ ...entry, openedAt: now() }, ...others(entry.folder.id)]);
    },
    remove(folderId) {
      write(others(folderId));
    },
  };
}
