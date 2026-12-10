import {
  corruptAssets,
  newId,
  packProject,
  projectFileName,
  TTB_EXTENSION,
  TTB_MIME,
  unpackProject,
  type Generator,
  type Project,
} from "@ttb/core";
import type { Platform } from "@ttb/platform";

/** Recorded in every written project, so a newer app can tell who wrote it. */
export const GENERATOR: Generator = { name: "Tabletop Builder", version: __APP_VERSION__ };

/** Writes a project and its assets to a .ttb file via the platform. */
export async function exportProjectFile(platform: Platform, project: Project): Promise<void> {
  const assets = new Map<string, Uint8Array>();
  for (const a of project.assets) {
    const bytes = await platform.assets.get(a.id);
    if (bytes) assets.set(a.id, bytes);
  }
  await platform.files.saveAs(
    projectFileName(project),
    packProject(project, assets, GENERATOR),
    TTB_MIME,
  );
}

/**
 * Reads a .ttb and checks every asset against its SHA-256: damaged ones are
 * dropped and reported as missing. Throws on a file that is not a project
 * or comes from a newer app.
 */
export async function unpackVerified(data: Uint8Array): Promise<ReturnType<typeof unpackProject>> {
  const unpacked = unpackProject(data);
  for (const id of await corruptAssets(unpacked.assets)) {
    unpacked.assets.delete(id);
    unpacked.missing.push(id);
  }
  return unpacked;
}

export interface ImportResult {
  project: Project;
  missing: string[];
  renamed: boolean;
}

/**
 * Reads a .ttb into the local store. A project whose id already exists is
 * imported as a copy so nothing local is overwritten. Assets whose bytes do
 * not match their SHA-256 are skipped and reported as missing.
 */
export async function importProjectFile(
  platform: Platform,
  data: Uint8Array,
): Promise<ImportResult> {
  const { project, assets, missing } = await unpackVerified(data);
  for (const [id, bytes] of assets) {
    if (!(await platform.assets.has(id))) await platform.assets.put(id, bytes);
  }
  const exists = (await platform.projects.load(project.id)) !== undefined;
  const result: Project = exists
    ? { ...project, id: newId("p"), name: `${project.name} (2)` }
    : project;
  await platform.projects.save(result);
  return { project: result, missing, renamed: exists };
}

export async function pickAndImport(platform: Platform): Promise<ImportResult[]> {
  const files = await platform.files.pick({ accept: [TTB_EXTENSION, ".zip"], multiple: true });
  const results: ImportResult[] = [];
  for (const f of files) results.push(await importProjectFile(platform, f.data));
  return results;
}
