import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Project } from "@ttb/core";
import type { ProjectSummary } from "../index";
import type { DirHandle } from "./folders";

interface TtbDB extends DBSchema {
  projects: { key: string; value: { id: string; doc: Project } };
  summaries: { key: string; value: ProjectSummary };
  assets: { key: string; value: { id: string; data: Uint8Array } };
  /** Handles of project folders on disk, by FolderRef id. */
  folders: { key: string; value: { id: string; handle: DirHandle } };
}

export const DB_NAME = "tabletop-builder";
const DB_VERSION = 2;

export type Db = IDBPDatabase<TtbDB>;

export function openDb(name = DB_NAME): Promise<Db> {
  return openDB<TtbDB>(name, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        // Project docs and their summaries are split so the library list stays cheap.
        db.createObjectStore("projects", { keyPath: "id" });
        db.createObjectStore("summaries", { keyPath: "id" });
        db.createObjectStore("assets", { keyPath: "id" });
      }
      if (oldVersion < 2) db.createObjectStore("folders", { keyPath: "id" });
    },
  });
}
