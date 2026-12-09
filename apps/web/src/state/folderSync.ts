import {
  diffFiles,
  projectPaths,
  writeProjectFolder,
  type AssetBytes,
  type Project,
  type ProjectFiles,
} from "@ttb/core";
import type { FolderRef, Platform } from "@ttb/platform";
import { GENERATOR } from "./files";
import type { FolderLinks } from "./folderLinks";

/** Writes a linked project into its folder after every save. */
export interface FolderSync {
  /** Same platform, whose `projects.save` also updates the linked folder. */
  platform: Platform;
  /** Records the files known to be on disk, e.g. right after reading the folder. */
  remember(folder: FolderRef, files: ProjectFiles): void;
}

/**
 * Only files that changed since the last write are written, and only the
 * project's own files are ever removed. Writes run one at a time.
 */
export function withFolderSync(platform: Platform, links: FolderLinks): FolderSync {
  const onDisk = new Map<string, ProjectFiles>();
  const assetCache: AssetBytes = new Map();
  let queue: Promise<unknown> = Promise.resolve();

  const remember = (folder: FolderRef, files: ProjectFiles) => {
    const own = new Set(projectPaths(files));
    onDisk.set(folder.id, new Map([...files].filter(([path]) => own.has(path))));
  };

  const assetBytes = async (project: Project): Promise<AssetBytes> => {
    for (const { id } of project.assets) {
      if (assetCache.has(id)) continue;
      const bytes = await platform.assets.get(id);
      if (bytes) assetCache.set(id, bytes);
    }
    return assetCache;
  };

  const writeFolder = async (project: Project, folder: FolderRef) => {
    const folders = platform.folders;
    if (!folders) return;
    if (!onDisk.has(folder.id)) remember(folder, await folders.read(folder));
    const files = writeProjectFolder(project, await assetBytes(project), GENERATOR);
    const changes = diffFiles(onDisk.get(folder.id)!, files);
    if (changes.write.size || changes.remove.length) await folders.write(folder, changes);
    onDisk.set(folder.id, files);
  };

  const save = async (project: Project) => {
    await platform.projects.save(project);
    const folder = links.get(project.id);
    if (folder) await writeFolder(project, folder);
  };

  return {
    platform: {
      ...platform,
      projects: {
        ...platform.projects,
        save(project) {
          const run = queue.then(() => save(project));
          queue = run.catch(() => undefined);
          return run;
        },
      },
    },
    remember,
  };
}
