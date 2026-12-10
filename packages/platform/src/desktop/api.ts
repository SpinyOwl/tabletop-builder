import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import * as dialog from "@tauri-apps/plugin-dialog";
import * as fs from "@tauri-apps/plugin-fs";
import type { AppUpdates, AppWindow, FontFace } from "../index";
import { tauriUpdates } from "./updates";
import { tauriWindow } from "./window";

/** The parts of Tauri's fs plugin the desktop platform uses; faked in tests. */
export interface DesktopFs {
  readDir(path: string): Promise<{ name: string; isDirectory: boolean }[]>;
  readFile(path: string): Promise<Uint8Array>;
  writeFile(path: string, data: Uint8Array): Promise<void>;
  mkdir(path: string, options: { recursive: boolean }): Promise<void>;
  remove(path: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  watch(
    path: string,
    onEvent: (event: { paths: string[] }) => void,
    options: { recursive: boolean; delayMs: number },
  ): Promise<() => void>;
}

export interface DialogFilter {
  name: string;
  extensions: string[];
}

/** The parts of Tauri's dialog plugin the desktop platform uses; faked in tests. */
export interface DesktopDialogs {
  open(options: {
    directory?: boolean;
    multiple?: boolean;
    filters?: DialogFilter[];
  }): Promise<string | string[] | null>;
  save(options: { defaultPath?: string; filters?: DialogFilter[] }): Promise<string | null>;
  confirm(message: string, options?: { title?: string; kind?: "warning" }): Promise<boolean>;
}

/** Paths the OS asked the app to open, queued by the Rust side (`opens.rs`). */
export interface DesktopOpens {
  /** Takes the queued paths. */
  take(): Promise<string[]>;
  /** Calls back when new paths are queued; resolves to a function that stops it. */
  onQueued(callback: () => void): Promise<() => void>;
}

/** Installed fonts, read by the Rust side (`fonts.rs`). */
export interface DesktopFonts {
  families(): Promise<string[]>;
  /** PostScript name of the installed face nearest to the request. */
  nearest(face: FontFace): Promise<string | null>;
  file(postscriptName: string): Promise<Uint8Array>;
}

export interface DesktopApi {
  fs: DesktopFs;
  dialog: DesktopDialogs;
  opens: DesktopOpens;
  fonts: DesktopFonts;
  window: AppWindow;
  updates: AppUpdates;
}

const opens: DesktopOpens = {
  take: () => invoke<string[]>("take_open_requests"),
  onQueued: (callback) => listen("open-requests", callback),
};

const fonts: DesktopFonts = {
  families: () => invoke<string[]>("system_font_families"),
  nearest: (face) => invoke<string | null>("system_font_face", { ...face }),
  file: async (postscriptName) =>
    new Uint8Array(await invoke<ArrayBuffer>("system_font_file", { postscriptName })),
};

export const tauriApi: DesktopApi = {
  fs,
  dialog,
  opens,
  fonts,
  window: tauriWindow,
  updates: tauriUpdates,
};
