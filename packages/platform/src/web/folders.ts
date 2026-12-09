import type { ProjectFiles } from "@ttb/core";
import type { FolderAccess } from "../index";
import type { Db } from "./db";

/** The parts of the File System Access API used here; Chromium only. */
export interface DirHandle {
  kind: "directory";
  name: string;
  values(): AsyncIterable<DirHandle | FileHandle>;
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<DirHandle>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<FileHandle>;
  removeEntry(name: string): Promise<void>;
  queryPermission?(options: { mode: "readwrite" }): Promise<PermissionState>;
  requestPermission?(options: { mode: "readwrite" }): Promise<PermissionState>;
}

export interface FileHandle {
  kind: "file";
  name: string;
  getFile(): Promise<Blob>;
  createWritable(): Promise<{ write(data: Blob): Promise<void>; close(): Promise<void> }>;
}

type DirectoryPicker = (options: { mode: "readwrite" }) => Promise<DirHandle>;

const isHidden = (name: string) => name.startsWith(".");

/** Reads every file under `dir` into `out`, keyed by its path below the root. */
export async function readDir(dir: DirHandle, out: ProjectFiles = new Map(), prefix = "") {
  for await (const entry of dir.values()) {
    if (isHidden(entry.name)) continue;
    const path = prefix + entry.name;
    if (entry.kind === "directory") await readDir(entry, out, `${path}/`);
    else out.set(path, new Uint8Array(await (await entry.getFile()).arrayBuffer()));
  }
  return out;
}

/** Directory that holds `path` and the file name in it; creates folders on the way. */
async function locate(root: DirHandle, path: string, create: boolean) {
  const parts = path.split("/");
  const name = parts.pop()!;
  let dir = root;
  for (const part of parts) dir = await dir.getDirectoryHandle(part, { create });
  return { dir, name };
}

export async function writeFile(root: DirHandle, path: string, data: Uint8Array) {
  const { dir, name } = await locate(root, path, true);
  const writable = await (await dir.getFileHandle(name, { create: true })).createWritable();
  await writable.write(new Blob([data as Uint8Array<ArrayBuffer>]));
  await writable.close();
}

/** Deletes a file; one that is already gone is not an error. */
export async function removeFile(root: DirHandle, path: string) {
  try {
    const { dir, name } = await locate(root, path, false);
    await dir.removeEntry(name);
  } catch (e) {
    if ((e as Error).name !== "NotFoundError") throw e;
  }
}

async function hasAccess(dir: DirHandle): Promise<boolean> {
  const mode = { mode: "readwrite" } as const;
  if ((await dir.queryPermission?.(mode)) === "granted") return true;
  return (await dir.requestPermission?.(mode)) === "granted";
}

/** Where folder handles survive page reloads. */
export interface HandleStore {
  get(id: string): Promise<DirHandle | undefined>;
  put(id: string, handle: DirHandle): Promise<void>;
  delete(id: string): Promise<void>;
}

/** Keeps handles in IndexedDB, which can store them across sessions. */
export function idbHandleStore(db: Promise<Db>): HandleStore {
  return {
    async get(id) {
      return (await (await db).get("folders", id))?.handle;
    },
    async put(id, handle) {
      await (await db).put("folders", { id, handle });
    },
    async delete(id) {
      await (await db).delete("folders", id);
    },
  };
}

/** Folder access through the File System Access API. */
export function createWebFolders(handles: HandleStore, picker: DirectoryPicker): FolderAccess {
  const handle = (id: string) => handles.get(id);
  const required = async (id: string) => {
    const dir = await handle(id);
    if (!dir) throw new Error(`Folder ${id} is not known`);
    return dir;
  };
  return {
    async pick() {
      try {
        const dir = await picker({ mode: "readwrite" });
        const ref = { id: crypto.randomUUID(), name: dir.name };
        await handles.put(ref.id, dir);
        return ref;
      } catch (e) {
        if ((e as Error).name === "AbortError") return undefined;
        throw e;
      }
    },
    async ensureAccess(folder) {
      const dir = await handle(folder.id);
      return dir ? hasAccess(dir) : false;
    },
    async read(folder) {
      return readDir(await required(folder.id));
    },
    async write(folder, changes) {
      const root = await required(folder.id);
      // Removing first keeps a case-only rename (Hero → hero) on a
      // case-insensitive disk from deleting the file it just wrote.
      for (const path of changes.remove) await removeFile(root, path);
      for (const [path, data] of changes.write) await writeFile(root, path, data);
    },
    async forget(folder) {
      await handles.delete(folder.id);
    },
  };
}

/** The browser's directory picker, if it has one. */
export function directoryPicker(): DirectoryPicker | undefined {
  return (globalThis as { showDirectoryPicker?: DirectoryPicker }).showDirectoryPicker;
}
