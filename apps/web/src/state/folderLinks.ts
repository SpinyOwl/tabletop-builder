import { createContext, use } from "react";
import type { FolderRef } from "@ttb/platform";
import type { FolderSync } from "./folderSync";
import type { RecentFolders } from "./recentFolders";

/** Which project lives in which folder on disk. */
export interface FolderLinks {
  get(projectId: string): FolderRef | undefined;
  set(projectId: string, folder: FolderRef): void;
  remove(projectId: string): void;
}

const STORAGE_KEY = "ttb.folderLinks";

/** Links kept in localStorage: UI state of this browser, not part of the document. */
export function localFolderLinks(storage: Storage = localStorage): FolderLinks {
  const read = (): Record<string, FolderRef> =>
    JSON.parse(storage.getItem(STORAGE_KEY) ?? "{}") as Record<string, FolderRef>;
  const write = (links: Record<string, FolderRef>) =>
    storage.setItem(STORAGE_KEY, JSON.stringify(links));
  return {
    get: (projectId) => read()[projectId],
    set(projectId, folder) {
      write({ ...read(), [projectId]: folder });
    },
    remove(projectId) {
      const { [projectId]: _removed, ...rest } = read();
      write(rest);
    },
  };
}

/** Folder links, recently opened folders and the sync that reads and writes them. */
export interface ProjectFolders extends Pick<FolderSync, "remember" | "read"> {
  links: FolderLinks;
  recent: RecentFolders;
}

export const ProjectFoldersContext = createContext<ProjectFolders | null>(null);

export function useProjectFolders(): ProjectFolders {
  const folders = use(ProjectFoldersContext);
  if (!folders) throw new Error("useProjectFolders must be used inside <ProjectFoldersContext>");
  return folders;
}
