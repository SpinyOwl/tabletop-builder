import type { Font, Project } from "@ttb/core";
import { FontLibrary, type FontFile, type FontQuery } from "@ttb/export";
import type { AssetStore } from "@ttb/platform";
import { builtinFiles, type BuiltinFontFile } from "./builtinFonts";

/** The face every export can fall back to for glyphs a family lacks. */
const FALLBACK: FontQuery = { family: "Noto Sans", weight: 400, italic: false };

export interface LoadedFonts {
  library: FontLibrary;
  /** The files in the library, for the HTML engine. */
  files: FontFile[];
  /** Families with no font file: their text stays text and may print differently. */
  missing: string[];
}

type Fetch = (url: string) => Promise<Uint8Array>;

const fetchBytes: Fetch = async (url) => new Uint8Array(await (await fetch(url)).arrayBuffer());

const sameFamily = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

async function loadBuiltin(file: BuiltinFontFile, load: Fetch): Promise<FontFile> {
  return { ...file, bytes: await load(await file.load()) };
}

async function loadUploaded(font: Font, assets: AssetStore): Promise<FontFile | undefined> {
  const bytes = font.asset ? await assets.get(font.asset) : undefined;
  return (
    bytes && { family: font.family, weight: font.weight, italic: font.style === "italic", bytes }
  );
}

/**
 * Loads, once each, the bundled files and the project's uploaded fonts the
 * faces need into one library, and names the families nothing was found for.
 */
export async function loadFontLibrary(
  project: Project,
  queries: readonly FontQuery[],
  assets: AssetStore,
  load: Fetch = fetchBytes,
): Promise<LoadedFonts> {
  const faces = [FALLBACK, ...queries];
  const builtin = new Set(faces.flatMap(builtinFiles));
  const uploaded = project.fonts.filter((f) => faces.some((q) => sameFamily(q.family, f.family)));
  const files = await Promise.all([
    ...[...builtin].map((f) => loadBuiltin(f, load)),
    ...uploaded.map((f) => loadUploaded(f, assets)),
  ]);
  const library = new FontLibrary(FALLBACK.family);
  const loaded = files.filter((file): file is FontFile => !!file && library.add(file));
  const missing = [...new Set(queries.map((q) => q.family))].filter((f) => !library.has(f));
  return { library, files: loaded, missing };
}
