import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { openDb } from "./db";
import {
  createWebFolders,
  idbHandleStore,
  type DirHandle,
  type FileHandle,
  type HandleStore,
} from "./folders";

/** In-memory stand-in for a FileSystemDirectoryHandle. */
function fakeDir(name: string): DirHandle {
  const entries = new Map<string, DirHandle | FileHandle>();
  const notFound = () => Object.assign(new Error("gone"), { name: "NotFoundError" });
  return {
    kind: "directory",
    name,
    async *values() {
      yield* entries.values();
    },
    async getDirectoryHandle(child, options) {
      const found = entries.get(child);
      if (found?.kind === "directory") return found;
      if (!options?.create) throw notFound();
      const dir = fakeDir(child);
      entries.set(child, dir);
      return dir;
    },
    async getFileHandle(child, options) {
      const found = entries.get(child);
      if (found?.kind === "file") return found;
      if (!options?.create) throw notFound();
      let blob = new Blob([]);
      const file: FileHandle = {
        kind: "file",
        name: child,
        async getFile() {
          return blob;
        },
        async createWritable() {
          return {
            async write(data) {
              blob = data;
            },
            close: () => Promise.resolve(),
          };
        },
      };
      entries.set(child, file);
      return file;
    },
    async removeEntry(child) {
      if (!entries.delete(child)) throw notFound();
    },
    async queryPermission() {
      return "granted";
    },
  };
}

function memoryHandles(): HandleStore {
  const map = new Map<string, DirHandle>();
  return {
    async get(id) {
      return map.get(id);
    },
    async put(id, handle) {
      map.set(id, handle);
    },
    async delete(id) {
      map.delete(id);
    },
  };
}

const text = (s: string) => new TextEncoder().encode(s);

async function setup() {
  const root = fakeDir("My game");
  const folders = createWebFolders(memoryHandles(), async () => root);
  const folder = (await folders.pick())!;
  return { root, folders, folder };
}

describe("web folders", () => {
  it("keeps the picked folder and reads back what it wrote", async () => {
    const { folders, folder } = await setup();
    expect(folder.name).toBe("My game");
    expect(await folders.ensureAccess(folder)).toBe(true);
    const files = new Map([
      ["project.json", text("{}")],
      ["decks/Spells.json", text("[]")],
    ]);
    await folders.write(folder, { write: files, remove: [] });
    expect(await folders.read(folder)).toEqual(files);
  });

  it("removes files, ignoring ones already gone", async () => {
    const { folders, folder } = await setup();
    await folders.write(folder, { write: new Map([["a.json", text("1")]]), remove: [] });
    await folders.write(folder, { write: new Map(), remove: ["a.json", "missing/b.json"] });
    expect(await folders.read(folder)).toEqual(new Map());
  });

  it("skips hidden entries such as .git", async () => {
    const { root, folders, folder } = await setup();
    await (
      await root.getDirectoryHandle(".git", { create: true })
    ).getFileHandle("HEAD", {
      create: true,
    });
    expect(await folders.read(folder)).toEqual(new Map());
  });

  it("returns undefined when the picker is cancelled", async () => {
    const abort = Object.assign(new Error("cancel"), { name: "AbortError" });
    const folders = createWebFolders(memoryHandles(), () => Promise.reject(abort));
    expect(await folders.pick()).toBeUndefined();
  });

  it("forgets a folder", async () => {
    const { folders, folder } = await setup();
    await folders.forget(folder);
    expect(await folders.ensureAccess(folder)).toBe(false);
  });
});

describe("IndexedDB handle store", () => {
  it("keeps and drops handles", async () => {
    const store = idbHandleStore(openDb("test-" + Math.random()));
    // Real handles are structured-cloneable; a plain object stands in for one.
    const handle = { kind: "directory", name: "My game" } as unknown as DirHandle;
    await store.put("f1", handle);
    expect(await store.get("f1")).toEqual(handle);
    await store.delete("f1");
    expect(await store.get("f1")).toBeUndefined();
  });
});
