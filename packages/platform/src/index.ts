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
}

export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: string;
}

export interface ProjectStore {
  list(): Promise<ProjectSummary[]>;
  load(id: string): Promise<Uint8Array | undefined>;
  save(id: string, name: string, data: Uint8Array): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface PickedFile {
  name: string;
  data: Uint8Array;
}

export interface FileAccess {
  pick(options: { accept: string[]; multiple?: boolean }): Promise<PickedFile[]>;
  saveAs(suggestedName: string, data: Uint8Array | Blob): Promise<void>;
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
  files: FileAccess;
  fonts: FontProvider;
  dialogs: Dialogs;
}

/** Detects the runtime without importing any Tauri code. */
export function detectRuntime(scope: object = globalThis): RuntimeKind {
  return "__TAURI_INTERNALS__" in scope ? "desktop" : "web";
}
