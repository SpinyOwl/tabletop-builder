import { MANIFEST_FILE, readProjectFolder, rehashAssets, type Project } from "@ttb/core";
import type { FolderRef, Platform } from "@ttb/platform";
import type { ProjectFolders } from "./folderLinks";

export interface LoadedFolder {
  project: Project;
  /** Assets listed in assets.json but absent on disk. */
  missing: string[];
}

/**
 * Reads a folder into the library copy and links them. Images edited on disk
 * get new ids. `platform` is the synced one, so the save also brings the
 * folder to the current format.
 */
async function loadFolder(
  platform: Platform,
  folders: ProjectFolders,
  folder: FolderRef,
): Promise<LoadedFolder> {
  const files = await platform.folders!.read(folder);
  const { project, assets, missing } = await rehashAssets(readProjectFolder(files));
  for (const [id, bytes] of assets) {
    if (!(await platform.assets.has(id))) await platform.assets.put(id, bytes);
  }
  folders.remember(folder, files);
  folders.links.set(project.id, folder);
  await platform.projects.save(project);
  return { project, missing };
}

/** Lets the user pick a project folder and opens it. Undefined when cancelled. */
export async function openProjectFolder(
  platform: Platform,
  folders: ProjectFolders,
): Promise<LoadedFolder | undefined> {
  const folder = await platform.folders?.pick();
  return folder && loadFolder(platform, folders, folder);
}

/**
 * Before a linked project opens: asks for access to its folder (call from a
 * click) and reloads it, so changes made on disk show up. False when the
 * user denies access; the library copy still opens.
 */
export async function refreshFromFolder(
  platform: Platform,
  folders: ProjectFolders,
  projectId: string,
): Promise<boolean> {
  const folder = folders.links.get(projectId);
  if (!folder || !platform.folders) return true;
  if (!(await platform.folders.ensureAccess(folder))) return false;
  await loadFolder(platform, folders, folder);
  return true;
}

/**
 * Links a library project to a folder the user picks and writes it there.
 * A folder that already holds a project is overwritten only after `confirm`.
 */
export async function saveProjectToFolder(
  platform: Platform,
  folders: ProjectFolders,
  project: Project,
  confirm: () => Promise<boolean>,
): Promise<FolderRef | undefined> {
  const access = platform.folders;
  const folder = await access?.pick();
  if (!access || !folder) return undefined;
  const files = await access.read(folder);
  if (files.has(MANIFEST_FILE) && !(await confirm())) {
    await access.forget(folder);
    return undefined;
  }
  folders.remember(folder, files);
  folders.links.set(project.id, folder);
  await platform.projects.save(project);
  return folder;
}
