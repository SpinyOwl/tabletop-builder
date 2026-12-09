import { strFromU8, unzipSync, zipSync, type Zippable } from "fflate";
import { parseProject } from "../model/migrations";
import type { Project } from "../model/project";
import { MANIFEST_FILE, readProjectFolder, writeProjectFolder, type Generator } from "./folder";
import type { ProjectFiles } from "./folder";
import { sha256Hex } from "./hash";
import { safeFileName } from "./names";

/**
 * .ttb = zip of exactly the project folder (see folder.ts). Images and fonts
 * are stored uncompressed, as they are compressed already.
 */
export const TTB_MIME = "application/vnd.tabletop-builder+zip";
export const TTB_EXTENSION = ".ttb";
const LEGACY_ASSET_DIR = "assets/";
const STORED = /\.(png|jpe?g|webp|gif|avif|woff2?|ttf|otf)$/i;

export type AssetBytes = Map<string, Uint8Array>;

export interface UnpackedProject {
  project: Project;
  assets: AssetBytes;
  /** Asset ids referenced by the project but absent in the file. */
  missing: string[];
}

export function packProject(
  project: Project,
  assets: AssetBytes,
  generator: Generator,
): Uint8Array {
  const zip: Zippable = {};
  for (const [path, bytes] of writeProjectFolder(project, assets, generator)) {
    zip[path] = STORED.test(path) ? [bytes, { level: 0 }] : bytes;
  }
  return zipSync(zip, { level: 6 });
}

/** Zip entries as folder files; a single top folder ("My game/…") is stripped. */
function zipEntries(data: Uint8Array): ProjectFiles {
  const entries = Object.entries(unzipSync(data)).filter(([path]) => !path.endsWith("/"));
  const manifest = entries.find(([p]) => p === MANIFEST_FILE || p.endsWith(`/${MANIFEST_FILE}`));
  const root = manifest ? manifest[0].slice(0, -MANIFEST_FILE.length) : "";
  return new Map(
    entries.filter(([p]) => p.startsWith(root)).map(([p, bytes]) => [p.slice(root.length), bytes]),
  );
}

/** Before schema v2 files, project.json held the whole document and assets/<sha256>. */
function unpackLegacy(doc: unknown, files: ProjectFiles): UnpackedProject {
  const project = parseProject(doc);
  const assets: AssetBytes = new Map();
  const missing: string[] = [];
  for (const asset of project.assets) {
    const bytes = files.get(LEGACY_ASSET_DIR + asset.id);
    if (bytes) assets.set(asset.id, bytes);
    else missing.push(asset.id);
  }
  return { project, assets, missing };
}

export function unpackProject(data: Uint8Array): UnpackedProject {
  const files = zipEntries(data);
  const json = files.get(MANIFEST_FILE);
  if (!json) throw new Error(`Not a Tabletop Builder file: ${MANIFEST_FILE} is missing`);
  const manifest = JSON.parse(strFromU8(json)) as Record<string, unknown>;
  if (Array.isArray(manifest.components)) return unpackLegacy(manifest, files);
  return readProjectFolder(files);
}

/** Ids of assets whose bytes do not hash to their id (damaged or edited files). */
export async function corruptAssets(assets: AssetBytes): Promise<string[]> {
  const corrupt: string[] = [];
  for (const [id, bytes] of assets) if ((await sha256Hex(bytes)) !== id) corrupt.push(id);
  return corrupt;
}

/** File-system-safe name for a project file. */
export function projectFileName(project: Pick<Project, "name">): string {
  return safeFileName(project.name, "project") + TTB_EXTENSION;
}
