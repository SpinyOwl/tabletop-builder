import { diffFiles, projectPaths, type ProjectFiles } from "@ttb/core";
import type { FolderRef, Platform } from "@ttb/platform";
import { exportProjectFile } from "./files";
import type { ProjectFolders } from "./folderLinks";
import type { ProjectStoreHook } from "./projectStore";

/** Whose version wins where the disk and unwritten edits changed the same file. */
export type ConflictChoice = "disk" | "mine" | "copy";

export type ReloadResult =
  | { kind: "unchanged" }
  | { kind: "reloaded"; paths: string[] }
  | { kind: "conflict"; paths: string[]; resolve(choice: ConflictChoice): Promise<void> };

/** Paths of the project's own files that differ between two states of the folder. */
export function changedPaths(before: ProjectFiles, after: ProjectFiles): string[] {
  const { write, remove } = diffFiles(ownFiles(before), ownFiles(after));
  return [...write.keys(), ...remove].sort();
}

function ownFiles(files: ProjectFiles): ProjectFiles {
  const own = new Set(projectPaths(files));
  return new Map([...files].filter(([path]) => own.has(path)));
}

/** `base` with `paths` taken from `from` (a path absent there is removed). */
export function takeFiles(base: ProjectFiles, from: ProjectFiles, paths: readonly string[]) {
  const merged = new Map(base);
  for (const path of paths) {
    const data = from.get(path);
    if (data) merged.set(path, data);
    else merged.delete(path);
  }
  return merged;
}

interface Context {
  platform: Platform;
  folders: ProjectFolders;
  store: ProjectStoreHook;
  folder: FolderRef;
}

/**
 * Brings changes made to the folder outside the app into the open project.
 * Files the app wrote itself are not changes. Disk changes to files the
 * editor has not written yet are a conflict the caller resolves.
 */
export async function reloadFromFolder(ctx: Context): Promise<ReloadResult> {
  const { platform, folders, store, folder } = ctx;
  const project = store.getState().project;
  const known = folders.known(folder);
  if (!project || !known || !platform.folders) return { kind: "unchanged" };
  await folders.idle();
  const disk = await platform.folders.read(folder);
  const outside = changedPaths(known, disk);
  if (!outside.length) return { kind: "unchanged" };
  const mine = await folders.filesOf(project);
  const local = new Set(changedPaths(known, mine));
  const conflicts = outside.filter((path) => local.has(path));

  const apply = async (taken: readonly string[]) => {
    const merged = takeFiles(mine, disk, taken);
    const { project: next } = await folders.parse(merged);
    folders.remember(folder, disk);
    store.getState().reload(next, changedPaths(disk, merged).length > 0);
  };

  if (!conflicts.length) {
    await apply(outside);
    return { kind: "reloaded", paths: outside };
  }
  const mergeable = outside.filter((path) => !local.has(path));
  // Autosave must not overwrite the disk version before the user has chosen.
  const release = folders.hold(folder);
  return {
    kind: "conflict",
    paths: conflicts,
    async resolve(choice) {
      if (choice === "copy") {
        await exportProjectFile(platform, { ...project, name: `${project.name} (mine)` });
      }
      release();
      await apply(choice === "mine" ? mergeable : outside);
    },
  };
}
