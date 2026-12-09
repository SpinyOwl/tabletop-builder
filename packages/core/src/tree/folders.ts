import { newId } from "../model/factory";
import type { Folder, Project, ResourceCategory } from "../model/project";
import { resourceEntry } from "./resourceActions";
import type { ResourceRef } from "./resourceTree";

/** Adds a folder to a category, at its root or inside another folder. */
export function createFolder(
  project: Project,
  category: ResourceCategory,
  name: string,
  parent?: string,
): Folder {
  const folder: Folder = { id: newId("f"), category, name, ...(parent ? { parent } : {}) };
  project.folders.push(folder);
  return folder;
}

export function renameFolder(project: Project, id: string, name: string): void {
  const folder = project.folders.find((f) => f.id === id);
  if (folder) folder.name = name;
}

/** Folder ids that contain this folder, nearest first. */
function ancestors(project: Project, id: string | undefined): string[] {
  const chain: string[] = [];
  for (let at = id; at && !chain.includes(at);) {
    chain.push(at);
    at = project.folders.find((f) => f.id === at)?.parent;
  }
  return chain;
}

/** Puts a folder inside another (or at the root); refuses moves into itself. */
export function moveFolder(project: Project, id: string, parent: string | undefined): boolean {
  const folder = project.folders.find((f) => f.id === id);
  if (!folder || ancestors(project, parent).includes(id)) return false;
  if (parent) folder.parent = parent;
  else delete folder.parent;
  return true;
}

/** Puts a resource in a folder, or back at its category root. */
export function moveToFolder(project: Project, ref: ResourceRef, folder: string | undefined): void {
  const entry = resourceEntry(project, ref);
  if (!entry) return;
  if (folder) entry.folder = folder;
  else delete entry.folder;
}

/** Removes a folder; what it held moves up to its parent. */
export function deleteFolder(project: Project, id: string): void {
  const folder = project.folders.find((f) => f.id === id);
  if (!folder) return;
  const up = folder.parent;
  for (const child of project.folders) if (child.parent === id) moveFolder(project, child.id, up);
  const entries = [
    ...project.components,
    ...project.decks,
    ...project.tables,
    ...Object.values(project.variables),
    ...project.icons,
    ...project.keywords,
    ...project.assets,
    ...project.printProfiles,
  ];
  for (const entry of entries) {
    if (entry.folder !== id) continue;
    if (up) entry.folder = up;
    else delete entry.folder;
  }
  project.folders = project.folders.filter((f) => f.id !== id);
}
