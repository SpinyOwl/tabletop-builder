import { parseProject } from "@ttb/core";
import type { Platform, ProjectStore, StorageInfo } from "../index";
import { byRecent, summarize } from "../summary";
import { DB_NAME, openDb, type Db } from "./db";
import { webFiles } from "./files";
import { createWebFolders, directoryPicker, idbHandleStore } from "./folders";
import { createWebAssets, type LegacyAssets } from "./opfsAssets";

export function createIdbProjectStore(
  name = DB_NAME,
): ProjectStore & { assets: LegacyAssets; db: Promise<Db> } {
  const db = openDb(name);
  return {
    db,
    async list() {
      return (await (await db).getAll("summaries")).sort(byRecent);
    },
    async load(id) {
      const rec = await (await db).get("projects", id);
      // Stored docs go through migrations too: older app versions may have written them.
      return rec ? parseProject(rec.doc) : undefined;
    },
    async save(project) {
      const tx = (await db).transaction(["projects", "summaries"], "readwrite");
      await Promise.all([
        tx.objectStore("projects").put({ id: project.id, doc: project }),
        tx.objectStore("summaries").put(summarize(project)),
        tx.done,
      ]);
    },
    async remove(id) {
      const tx = (await db).transaction(["projects", "summaries"], "readwrite");
      await Promise.all([
        tx.objectStore("projects").delete(id),
        tx.objectStore("summaries").delete(id),
        tx.done,
      ]);
    },
    assets: {
      async get(id) {
        return (await (await db).get("assets", id))?.data;
      },
      async put(id, data) {
        await (await db).put("assets", { id, data });
      },
      async has(id) {
        return (await (await db).getKey("assets", id)) !== undefined;
      },
      async keys() {
        return (await db).getAllKeys("assets");
      },
      async remove(id) {
        await (await db).delete("assets", id);
      },
    },
  };
}

const storage: StorageInfo = {
  async estimate() {
    if (!navigator.storage?.estimate) return undefined;
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    return { usage, quota };
  },
  async persisted() {
    return (await navigator.storage?.persisted?.()) ?? false;
  },
  async persist() {
    return (await navigator.storage?.persist?.()) ?? false;
  },
};

export function createWebPlatform(): Platform {
  const store = createIdbProjectStore();
  const picker = directoryPicker();
  return {
    kind: "web",
    capabilities: {
      watch: false,
      systemFonts: "queryLocalFonts" in globalThis,
      folders: picker !== undefined,
      saveInPlace: "showSaveFilePicker" in globalThis,
      projectsInFolders: false,
    },
    projects: store,
    assets: createWebAssets(store.assets),
    storage,
    files: webFiles,
    ...(picker ? { folders: createWebFolders(idbHandleStore(store.db), picker) } : {}),
    fonts: {
      async listSystemFonts() {
        // Local Font Access API (Chromium, behind a permission prompt).
        const query = (globalThis as { queryLocalFonts?: () => Promise<{ family: string }[]> })
          .queryLocalFonts;
        if (!query) return [];
        try {
          return [...new Set((await query()).map((f) => f.family))].sort();
        } catch {
          return [];
        }
      },
    },
    dialogs: {
      async confirm(message) {
        return window.confirm(message);
      },
    },
  };
}
