import * as dialog from "@tauri-apps/plugin-dialog";
import * as fs from "@tauri-apps/plugin-fs";

/** The parts of Tauri's fs plugin the desktop platform uses; faked in tests. */
export interface DesktopFs {
  readDir(path: string): Promise<{ name: string; isDirectory: boolean }[]>;
  readFile(path: string): Promise<Uint8Array>;
  writeFile(path: string, data: Uint8Array): Promise<void>;
  mkdir(path: string, options: { recursive: boolean }): Promise<void>;
  remove(path: string): Promise<void>;
  exists(path: string): Promise<boolean>;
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

export interface DesktopApi {
  fs: DesktopFs;
  dialog: DesktopDialogs;
}

export const tauriApi: DesktopApi = { fs, dialog };
