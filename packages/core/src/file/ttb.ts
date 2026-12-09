import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { parseProject } from "../model/migrations";
import type { Project } from "../model/project";

/**
 * .ttb = zip of project.json + assets/<sha256>.
 * Assets are stored uncompressed (images are compressed already).
 */
export const TTB_MIME = "application/vnd.tabletop-builder+zip";
export const TTB_EXTENSION = ".ttb";
const PROJECT_FILE = "project.json";
const ASSET_DIR = "assets/";

export type AssetBytes = Map<string, Uint8Array>;

export function packProject(project: Project, assets: AssetBytes = new Map()): Uint8Array {
  const files: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = {
    [PROJECT_FILE]: strToU8(JSON.stringify(project, null, 2)),
  };
  for (const asset of project.assets) {
    const bytes = assets.get(asset.id);
    if (bytes) files[ASSET_DIR + asset.id] = [bytes, { level: 0 }];
  }
  return zipSync(files, { level: 6 });
}

export interface UnpackedProject {
  project: Project;
  assets: AssetBytes;
  /** Asset ids referenced by the project but absent in the file. */
  missing: string[];
}

export function unpackProject(data: Uint8Array): UnpackedProject {
  const files = unzipSync(data);
  const json = files[PROJECT_FILE];
  if (!json) throw new Error("Not a Tabletop Builder file: project.json is missing");
  const project = parseProject(JSON.parse(strFromU8(json)));
  const assets: AssetBytes = new Map();
  const missing: string[] = [];
  for (const asset of project.assets) {
    const bytes = files[ASSET_DIR + asset.id];
    if (bytes) assets.set(asset.id, bytes);
    else missing.push(asset.id);
  }
  return { project, assets, missing };
}

/** File-system-safe name for a project file. */
export function projectFileName(project: Pick<Project, "name">): string {
  const base = project.name.trim().replace(/[\\/:*?"<>|]+/g, "_") || "project";
  return base + TTB_EXTENSION;
}
