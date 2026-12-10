import { useCallback, useEffect, useState } from "react";
import type { Project } from "@ttb/core";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import { useProjectFolders } from "../state/folderLinks";
import { reloadFromFolder, type ReloadResult } from "../state/folderReload";

type Conflict = Extract<ReloadResult, { kind: "conflict" }>;

/**
 * While a project kept in a folder is open, takes in changes made to the
 * folder outside the app. Returns the files just reloaded (for a notice) and
 * a conflict waiting for the user's choice.
 */
export function useFolderWatch(project: Project) {
  const platform = usePlatform();
  const folders = useProjectFolders();
  const store = useProjectStore();
  const [reloaded, setReloaded] = useState<string[] | null>(null);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const folder = folders.links.get(project.id);
  const folderId = folder?.id;

  useEffect(() => {
    const access = platform.folders;
    if (!folder || !platform.capabilities.watch || !access?.watch) return;
    let checking = Promise.resolve();
    const check = async () => {
      const result = await reloadFromFolder({ platform, folders, store, folder });
      if (result.kind === "reloaded") setReloaded(result.paths);
      if (result.kind === "conflict") setConflict(result);
    };
    return access.watch(folder, () => {
      checking = checking.then(check).catch(() => undefined);
    });
    // The folder object is rebuilt on every render; its id names it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platform, folders, store, folderId]);

  return {
    reloaded,
    clearReloaded: useCallback(() => setReloaded(null), []),
    conflict,
    clearConflict: useCallback(() => setConflict(null), []),
  };
}
