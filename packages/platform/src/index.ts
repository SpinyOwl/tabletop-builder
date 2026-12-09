import type { Project } from "@ttb/core";

/**
 * Everything that differs between the web build and the Tauri desktop build
 * sits behind this interface. Core, editor and export never touch browser or
 * OS APIs directly; each app passes its implementation at startup.
 */

export type RuntimeKind = "web" | "desktop";

export interface PlatformCapabilities {
  /** Can watch a folder and refresh assets when files change. */
  watch: boolean;
  /** Can list fonts installed on the system. */
  systemFonts: boolean;
  /** Can keep a project as a plain folder on disk. */
  folders: boolean;
  /** Can write back to the file a project was opened from. */
  saveInPlace: boolean;
}

export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: string;
  /** Counts for the library tile. */
  components: number;
  decks: number;
}

/** Autosaved working copies of projects. */
export interface ProjectStore {
  list(): Promise<ProjectSummary[]>;
  load(id: string): Promise<Project | undefined>;
  save(project: Project): Promise<void>;
  remove(id: string): Promise<void>;
}

/** Content-addressed binary assets (images, fonts), shared by all projects. */
export interface AssetStore {
  get(id: string): Promise<Uint8Array | undefined>;
  put(id: string, data: Uint8Array): Promise<void>;
  has(id: string): Promise<boolean>;
}

export interface StorageUsage {
  usage: number;
  quota: number;
}

export interface StorageInfo {
  estimate(): Promise<StorageUsage | undefined>;
  /** Whether the browser promised not to evict our data. */
  persisted(): Promise<boolean>;
  /** Asks the browser to keep our data; returns the new state. */
  persist(): Promise<boolean>;
}

export interface PickedFile {
  name: string;
  type: string;
  data: Uint8Array;
}

export interface FileAccess {
  /** Shows a file picker. Resolves to [] when cancelled. */
  pick(options: { accept: string[]; multiple?: boolean }): Promise<PickedFile[]>;
  /** Saves bytes under a suggested name (save dialog or download). */
  saveAs(suggestedName: string, data: Uint8Array, mime: string): Promise<void>;
}

export interface FontProvider {
  listSystemFonts(): Promise<string[]>;
}

export interface Dialogs {
  confirm(message: string): Promise<boolean>;
}

export interface Platform {
  kind: RuntimeKind;
  capabilities: PlatformCapabilities;
  projects: ProjectStore;
  assets: AssetStore;
  storage: StorageInfo;
  files: FileAccess;
  fonts: FontProvider;
  dialogs: Dialogs;
}

/** Detects the runtime without importing any Tauri code. */
export function detectRuntime(scope: object = globalThis): RuntimeKind {
  return "__TAURI_INTERNALS__" in scope ? "desktop" : "web";
}

export { createMemoryPlatform } from "./memory";
