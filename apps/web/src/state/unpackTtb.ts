import { useEffect, useState } from "react";
import { writeProjectFolder, type Project, type ProjectFiles } from "@ttb/core";
import type { FolderRef, Platform } from "@ttb/platform";
import { GENERATOR, unpackVerified } from "./files";
import type { ProjectFolders } from "./folderLinks";
import type { LoadedFolder } from "./folderSync";
import { loadFolder } from "./projectFolders";

/** A .ttb read and checked, ready to be written out as a project folder. */
export interface ProjectFolderFiles {
  project: Project;
  files: ProjectFiles;
  /** Assets absent from the file or damaged in it. */
  missing: number;
}

export async function readProjectFile(data: Uint8Array): Promise<ProjectFolderFiles> {
  const { project, assets, missing } = await unpackVerified(data);
  return {
    project,
    files: writeProjectFolder(project, assets, GENERATOR),
    missing: missing.length,
  };
}

/**
 * Writes the project into a new or empty folder and opens it from there; the
 * .ttb itself is left as it is. Undefined when the folder already holds files.
 */
export async function unpackInto(
  platform: Platform,
  folders: ProjectFolders,
  folder: FolderRef,
  unpacked: ProjectFolderFiles,
): Promise<LoadedFolder | undefined> {
  const access = platform.folders;
  if (!access) return undefined;
  if ((await access.ensureAccess(folder)) && (await access.read(folder)).size) return undefined;
  await access.write(folder, { write: unpacked.files, remove: [] });
  return loadFolder(platform, folders, folder);
}

/** The .ttb read and checked, or why it could not be. */
export function useCheckedFile(data: Uint8Array) {
  const [result, setResult] = useState<ProjectFolderFiles | Error | null>(null);
  useEffect(() => {
    let live = true;
    readProjectFile(data).then(
      (r) => live && setResult(r),
      (e: Error) => live && setResult(e),
    );
    return () => {
      live = false;
    };
  }, [data]);
  return result;
}
