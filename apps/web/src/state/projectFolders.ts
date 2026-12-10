import { MANIFEST_FILE, type Project } from "@ttb/core";
import type { FolderRef, Platform } from "@ttb/platform";
import type { ProjectFolders } from "./folderLinks";
import type { LoadedFolder } from "./folderSync";

/** Links a project to its folder and puts the folder first among the recent ones. */
function link(folders: ProjectFolders, project: Project, folder: FolderRef) {
  folders.links.set(project.id, folder);
  folders.recent.touch({ folder, projectId: project.id, name: project.name });
}

/**
 * Reads a folder and links the project to it. `platform` is the synced one,
 * so the save also brings the folder to the current format.
 */
export async function loadFolder(
  platform: Platform,
  folders: ProjectFolders,
  folder: FolderRef,
): Promise<LoadedFolder> {
  const loaded = await folders.read(folder);
  link(folders, loaded.project, folder);
  await platform.projects.save(loaded.project);
  return loaded;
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
 * user denies access or the folder is gone; on the web the library copy
 * still opens.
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
 * Links a project to a folder the user picks and writes it there.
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
  link(folders, project, folder);
  await platform.projects.save(project);
  return folder;
}
