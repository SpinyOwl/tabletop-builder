import type { FileChanges, Project, ProjectFiles } from "@ttb/core";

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
  /**
   * A project linked to a folder lives only there: autosave writes the folder
   * and the project store keeps working copies of unsaved projects alone.
   */
  projectsInFolders: boolean;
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

/** A folder on disk the user picked; plain data, safe to keep in app state. */
export interface FolderRef {
  /** Key under which the platform keeps its handle to the folder. */
  id: string;
  /** Folder name as shown to the user. */
  name: string;
}

/** Changes to write into a folder: files to create or replace, paths to delete. */
export type FolderChanges = FileChanges;

/** Project folders on disk. Paths are relative and use "/". */
export interface FolderAccess {
  /** Shows a folder picker. Resolves to undefined when cancelled. */
  pick(): Promise<FolderRef | undefined>;
  /**
   * Makes sure the app may read and write the folder; may ask the user, so
   * call it from a click. False when denied or when the folder is gone.
   */
  ensureAccess(folder: FolderRef): Promise<boolean>;
  /** Every file in the folder, skipping hidden entries such as .git. */
  read(folder: FolderRef): Promise<ProjectFiles>;
  write(folder: FolderRef, changes: FolderChanges): Promise<void>;
  /** Drops the kept handle; the folder on disk is untouched. */
  forget(folder: FolderRef): Promise<void>;
  /**
   * Calls back with the paths of changed files below the folder, a few at a
   * time. Present when `capabilities.watch` is true; returns a stop function.
   */
  watch?(folder: FolderRef, onChange: (paths: string[]) => void): () => void;
}

/** A file or folder the OS asked the app to open: launch arguments, a second launch, a double-click. */
export type OpenRequest =
  | { kind: "folder"; folder: FolderRef }
  | {
      kind: "projectFile";
      name: string;
      data: Uint8Array;
      /** Folder next to the file, named after it, where it unpacks by default. */
      beside: FolderRef;
    };

export interface OpenRequests {
  /** Calls `listener` for requests waiting since start-up and every later one. */
  subscribe(listener: (request: OpenRequest) => void): () => void;
}

/** A face of an installed font, as export asks for it. */
export interface FontFace {
  family: string;
  weight: number;
  italic: boolean;
}

/** The file of an installed face. */
export interface SystemFontFile {
  bytes: Uint8Array;
  /** Picks the face when `bytes` is a collection (.ttc). */
  postscriptName: string;
}

export interface FontProvider {
  listSystemFonts(): Promise<string[]>;
  /**
   * The file of the installed face nearest to `face`, so export can draw its
   * text as curves. Present where the platform can read system font files.
   */
  loadSystemFont?(face: FontFace): Promise<SystemFontFile | undefined>;
}

export interface Dialogs {
  confirm(message: string): Promise<boolean>;
}

/** A clipboard or app item the OS draws and handles itself. */
export type StandardMenuItem = "cut" | "copy" | "paste" | "selectAll" | "hide" | "quit";

/** One entry of a native menu. */
export type NativeMenuEntry =
  | { kind: "item"; id: string; label: string; accelerator?: string; enabled: boolean }
  | { kind: "standard"; item: StandardMenuItem; label: string }
  | { kind: "separator" }
  | { kind: "submenu"; label: string; items: NativeMenuEntry[] };

/** A menu of the window's menu bar (File, Edit…). */
export interface NativeMenu {
  label: string;
  items: NativeMenuEntry[];
}

/** The app window, where the OS gives it a title and a menu bar (desktop). */
export interface AppWindow {
  /** Replaces the menu bar; a click on an `item` entry calls `onItem` with its id. */
  setMenu(menus: readonly NativeMenu[], onItem: (id: string) => void): Promise<void>;
  setTitle(title: string): Promise<void>;
}

/** A newer release of the app, found by `AppUpdates.check`. */
export interface AvailableUpdate {
  version: string;
  notes?: string | undefined;
  /** Downloads and installs the update, then restarts the app. */
  install(): Promise<void>;
}

/** Updates of an installed app (desktop). */
export interface AppUpdates {
  /** The newest release when it is newer than this one; rejects when offline. */
  check(): Promise<AvailableUpdate | null>;
}

export interface Platform {
  kind: RuntimeKind;
  capabilities: PlatformCapabilities;
  projects: ProjectStore;
  assets: AssetStore;
  storage: StorageInfo;
  files: FileAccess;
  /** Present when `capabilities.folders` is true. */
  folders?: FolderAccess;
  fonts: FontProvider;
  dialogs: Dialogs;
  /** Present where the OS can hand files to the app (desktop). */
  opens?: OpenRequests;
  /** Present where the app has a native window (desktop). */
  window?: AppWindow;
  /** Present where the app updates itself (desktop). */
  updates?: AppUpdates;
}

/** Detects the runtime without importing any Tauri code. */
export function detectRuntime(scope: object = globalThis): RuntimeKind {
  return "__TAURI_INTERNALS__" in scope ? "desktop" : "web";
}

export { createMemoryPlatform } from "./memory";
