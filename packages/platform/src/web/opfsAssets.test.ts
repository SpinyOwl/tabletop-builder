import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { createIdbProjectStore } from "./index";
import { createOpfsAssets, createWebAssets, type OpfsDir, type OpfsFile } from "./opfsAssets";

/** An in-memory stand-in for an OPFS directory tree. */
function memoryDir(files = new Map<string, Uint8Array>()): OpfsDir & { files: typeof files } {
  const dirs = new Map<string, OpfsDir>();
  return {
    files,
    async getDirectoryHandle(name) {
      if (!dirs.has(name)) dirs.set(name, memoryDir());
      return dirs.get(name)!;
    },
    async getFileHandle(name, options): Promise<OpfsFile> {
      if (!files.has(name) && !options?.create) throw new DOMException("missing", "NotFoundError");
      return {
        getFile: async () => new Blob([(files.get(name) ?? new Uint8Array()).slice()]),
        createWritable: async () => ({
          write: async (data) => void files.set(name, data),
          close: async () => undefined,
        }),
      };
    },
  };
}

const legacyStore = () => createIdbProjectStore("test-" + Math.random()).assets;

describe("OPFS assets", () => {
  it("stores assets as files by id", async () => {
    const root = memoryDir();
    const assets = createOpfsAssets(root, legacyStore());
    await assets.put("sha/1", new Uint8Array([1, 2]));
    expect(await assets.get("sha/1")).toEqual(new Uint8Array([1, 2]));
    expect(await assets.has("sha/1")).toBe(true);
    expect(await assets.has("nope")).toBe(false);
    const dir = (await root.getDirectoryHandle("assets")) as ReturnType<typeof memoryDir>;
    expect([...dir.files.keys()]).toEqual(["sha%2F1"]);
  });

  it("moves an asset out of IndexedDB on first read", async () => {
    const legacy = legacyStore();
    await legacy.put("old", new Uint8Array([7]));
    const assets = createOpfsAssets(memoryDir(), legacy);
    expect(await assets.has("old")).toBe(true);
    expect(await assets.get("old")).toEqual(new Uint8Array([7]));
    expect(await legacy.has("old")).toBe(false);
    expect(await assets.get("old")).toEqual(new Uint8Array([7]));
  });

  it("migrates every IndexedDB asset", async () => {
    const legacy = legacyStore();
    await legacy.put("a", new Uint8Array([1]));
    await legacy.put("b", new Uint8Array([2]));
    const assets = createOpfsAssets(memoryDir(), legacy);
    expect(await assets.migrate()).toBe(2);
    expect(await legacy.keys()).toEqual([]);
    expect(await assets.get("b")).toEqual(new Uint8Array([2]));
  });

  it("falls back to IndexedDB without a writable OPFS", async () => {
    const legacy = legacyStore();
    const assets = createWebAssets(legacy, Promise.resolve(undefined));
    await assets.put("x", new Uint8Array([9]));
    expect(await legacy.get("x")).toEqual(new Uint8Array([9]));
  });

  it("starts moving old assets as soon as OPFS is there", async () => {
    const legacy = legacyStore();
    await legacy.put("x", new Uint8Array([9]));
    const assets = createWebAssets(legacy, Promise.resolve(memoryDir()));
    expect(await assets.get("x")).toEqual(new Uint8Array([9]));
    await expect.poll(() => legacy.keys()).toEqual([]);
  });
});
