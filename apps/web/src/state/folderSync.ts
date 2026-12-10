import {
  diffFiles,
  projectPaths,
  readProjectFolder,
  rehashAssets,
  writeProjectFolder,
  type AssetBytes,
  type Project,
  type ProjectFiles,
} from "@ttb/core";
import type { FolderRef, Platform, ProjectStore } from "@ttb/platform";
import { GENERATOR } from "./files";
import type { FolderLinks } from "./folderLinks";

export interface LoadedFolder {
  project: Project;
  /** Assets listed in assets.json but absent on disk. */
  missing: string[];
}

/** Writes a linked project into its folder after every save. */
export interface FolderSync {
  /** Same platform, whose `projects.save` also updates the linked folder. */
  platform: Platform;
  /** Records the files known to be on disk, e.g. right after reading the folder. */
  remember(folder: FolderRef, files: ProjectFiles): void;
  /**
   * Reads a project from its folder: stores its assets (images edited on disk
   * get new ids) and remembers the files, so the next save writes only changes.
   */
  read(folder: FolderRef): Promise<LoadedFolder>;
  /** Like `read`, from files already read; remembers nothing. */
  parse(files: ProjectFiles): Promise<LoadedFolder>;
  /** The project's own files as last read from or written to the folder. */
  known(folder: FolderRef): ProjectFiles | undefined;
  /** The files a project is written as. */
  filesOf(project: Project): Promise<ProjectFiles>;
  /** Resolves once the writes queued so far are done. */
  idle(): Promise<void>;
  /**
   * Stops writing to the folder, e.g. while the user decides a conflict with
   * the disk; the returned function resumes. Saves meanwhile still update `load`.
   */
  hold(folder: FolderRef): () => void;
}

/**
 * Only files that changed since the last write are written, and only the
 * project's own files are ever removed. Writes run one at a time. Where
 * `capabilities.projectsInFolders` holds, a linked project is kept in its
 * folder alone: its working copy leaves the project store on the first save.
 */
export function withFolderSync(platform: Platform, links: FolderLinks): FolderSync {
  const onDisk = new Map<string, ProjectFiles>();
  const assetCache: AssetBytes = new Map();
  /** Last saved state of projects kept only in folders, by project id. */
  const latest = new Map<string, Project>();
  const inFolders = platform.capabilities.projectsInFolders;
  const held = new Set<string>();
  let queue: Promise<unknown> = Promise.resolve();

  const remember = (folder: FolderRef, files: ProjectFiles) => {
    const own = new Set(projectPaths(files));
    onDisk.set(folder.id, new Map([...files].filter(([path]) => own.has(path))));
  };

  const parse = async (files: ProjectFiles): Promise<LoadedFolder> => {
    const { project, assets, missing } = await rehashAssets(readProjectFolder(files));
    for (const [id, bytes] of assets) {
      if (!(await platform.assets.has(id))) await platform.assets.put(id, bytes);
    }
    return { project, missing };
  };

  const read = async (folder: FolderRef): Promise<LoadedFolder> => {
    const files = await platform.folders!.read(folder);
    const loaded = await parse(files);
    remember(folder, files);
    return loaded;
  };

  const assetBytes = async (project: Project): Promise<AssetBytes> => {
    for (const { id } of project.assets) {
      if (assetCache.has(id)) continue;
      const bytes = await platform.assets.get(id);
      if (bytes) assetCache.set(id, bytes);
    }
    return assetCache;
  };

  const filesOf = async (project: Project) =>
    writeProjectFolder(project, await assetBytes(project), GENERATOR);

  const writeFolder = async (project: Project, folder: FolderRef) => {
    const folders = platform.folders;
    if (!folders || held.has(folder.id)) return;
    if (!onDisk.has(folder.id)) remember(folder, await folders.read(folder));
    const files = await filesOf(project);
    const changes = diffFiles(onDisk.get(folder.id)!, files);
    if (changes.write.size || changes.remove.length) await folders.write(folder, changes);
    onDisk.set(folder.id, files);
  };

  const keepInFolder = async (project: Project, folder: FolderRef) => {
    const first = !latest.has(project.id);
    latest.set(project.id, project);
    await writeFolder(project, folder);
    if (first) await platform.projects.remove(project.id);
  };

  const save = async (project: Project) => {
    const folder = links.get(project.id);
    if (folder && inFolders) return keepInFolder(project, folder);
    await platform.projects.save(project);
    if (folder) await writeFolder(project, folder);
  };

  const load: ProjectStore["load"] = async (id) => {
    const folder = inFolders ? links.get(id) : undefined;
    if (!folder) return platform.projects.load(id);
    const cached = latest.get(id);
    if (cached) return cached;
    const { project } = await read(folder);
    latest.set(id, project);
    return project;
  };

  return {
    platform: {
      ...platform,
      projects: {
        ...platform.projects,
        load,
        save(project) {
          const run = queue.then(() => save(project));
          queue = run.catch(() => undefined);
          return run;
        },
      },
    },
    remember,
    read,
    parse,
    known: (folder) => onDisk.get(folder.id),
    filesOf,
    idle: () => queue.then(() => undefined),
    hold(folder) {
      held.add(folder.id);
      return () => held.delete(folder.id);
    },
  };
}
