import type { AssetStore } from "../index";

/** The parts of the Origin Private File System API the asset store uses. */
export interface OpfsFile {
  getFile(): Promise<Blob>;
  createWritable(): Promise<{ write(data: Uint8Array): Promise<void>; close(): Promise<void> }>;
}

export interface OpfsDir {
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<OpfsDir>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<OpfsFile>;
}

/** The IndexedDB store assets lived in before; emptied as they move to OPFS. */
export interface LegacyAssets extends AssetStore {
  keys(): Promise<string[]>;
  remove(id: string): Promise<void>;
}

const DIR = "assets";
const fileName = (id: string) => encodeURIComponent(id);

/** The OPFS root when this browser can write files there from the page, else undefined. */
export async function opfsRoot(): Promise<OpfsDir | undefined> {
  const canWrite =
    typeof FileSystemFileHandle !== "undefined" &&
    "createWritable" in FileSystemFileHandle.prototype;
  if (!canWrite || !navigator.storage?.getDirectory) return undefined;
  try {
    return (await navigator.storage.getDirectory()) as unknown as OpfsDir;
  } catch {
    return undefined;
  }
}

async function readFile(dir: OpfsDir, id: string): Promise<Uint8Array | undefined> {
  try {
    const file = await (await dir.getFileHandle(fileName(id))).getFile();
    return new Uint8Array(await file.arrayBuffer());
  } catch {
    return undefined;
  }
}

async function writeFile(dir: OpfsDir, id: string, data: Uint8Array): Promise<void> {
  const writable = await (await dir.getFileHandle(fileName(id), { create: true })).createWritable();
  await writable.write(data);
  await writable.close();
}

/**
 * Assets as files in the Origin Private File System (one file per asset id).
 * Assets still in IndexedDB are read from there and moved over on first read;
 * `migrate` moves the rest.
 */
export function createOpfsAssets(
  root: OpfsDir,
  legacy: LegacyAssets,
): AssetStore & { migrate(): Promise<number> } {
  const dir = root.getDirectoryHandle(DIR, { create: true });

  const move = async (id: string, data: Uint8Array) => {
    await writeFile(await dir, id, data);
    await legacy.remove(id);
  };

  return {
    async get(id) {
      const own = await readFile(await dir, id);
      if (own) return own;
      const old = await legacy.get(id);
      if (old) await move(id, old);
      return old;
    },
    async put(id, data) {
      await writeFile(await dir, id, data);
    },
    async has(id) {
      return (await readFile(await dir, id)) !== undefined || (await legacy.has(id));
    },
    async migrate() {
      const ids = await legacy.keys();
      for (const id of ids) {
        const data = await legacy.get(id);
        if (data) await move(id, data);
      }
      return ids.length;
    },
  };
}

/**
 * Prefers OPFS and falls back to IndexedDB where the browser has no writable
 * OPFS; the move from IndexedDB starts in the background.
 */
export function createWebAssets(legacy: LegacyAssets, root = opfsRoot()): AssetStore {
  const store = root.then((dir) => {
    if (!dir) return legacy;
    const opfs = createOpfsAssets(dir, legacy);
    void opfs.migrate().catch(() => undefined);
    return opfs;
  });
  return {
    get: async (id) => (await store).get(id),
    put: async (id, data) => (await store).put(id, data),
    has: async (id) => (await store).has(id),
  };
}
