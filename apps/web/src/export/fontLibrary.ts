import type { Font, Project } from "@ttb/core";
import { FontLibrary, type FontFile, type FontQuery } from "@ttb/export";
import type { AssetStore, FontProvider, Platform } from "@ttb/platform";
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

/** Where font files come from: the project's uploads and, on desktop, the system. */
export type FontSources = Pick<Platform, "assets" | "fonts">;

const fetchBytes: Fetch = async (url) => new Uint8Array(await (await fetch(url)).arrayBuffer());

const sameFamily = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const uniqueFaces = (queries: readonly FontQuery[]) => [
  ...new Map(queries.map((q) => [`${q.family.toLowerCase()}|${q.weight}|${q.italic}`, q])).values(),
];

async function loadBuiltin(file: BuiltinFontFile, load: Fetch): Promise<FontFile> {
  return { ...file, bytes: await load(await file.load()) };
}

async function loadUploaded(font: Font, assets: AssetStore): Promise<FontFile | undefined> {
  const bytes = font.asset ? await assets.get(font.asset) : undefined;
  return (
    bytes && { family: font.family, weight: font.weight, italic: font.style === "italic", bytes }
  );
}

/** Installed faces for the queries of families neither bundled nor uploaded. */
async function loadSystem(
  queries: readonly FontQuery[],
  covered: (family: string) => boolean,
  fonts: FontProvider,
): Promise<(FontFile | undefined)[]> {
  const load = fonts.loadSystemFont;
  if (!load) return [];
  const wanted = queries.filter((q) => !covered(q.family));
  return Promise.all(
    wanted.map(async (q) => {
      const file = await load(q).catch(() => undefined);
      return file && { ...q, bytes: file.bytes, postscriptName: file.postscriptName };
    }),
  );
}

/**
 * Loads, once each, the bundled files, the project's uploaded fonts and, where
 * the platform reads them, installed system fonts the faces need into one
 * library, and names the families nothing was found for.
 */
export async function loadFontLibrary(
  project: Project,
  queries: readonly FontQuery[],
  { assets, fonts }: FontSources,
  load: Fetch = fetchBytes,
): Promise<LoadedFonts> {
  const faces = [FALLBACK, ...queries];
  const builtin = new Set(faces.flatMap(builtinFiles));
  const uploaded = project.fonts.filter((f) => faces.some((q) => sameFamily(q.family, f.family)));
  const covered = (family: string) =>
    [...builtin].some((f) => sameFamily(f.family, family)) ||
    uploaded.some((f) => sameFamily(f.family, family));
  const files = await Promise.all([
    ...[...builtin].map((f) => loadBuiltin(f, load)),
    ...uploaded.map((f) => loadUploaded(f, assets)),
    ...(await loadSystem(uniqueFaces(queries), covered, fonts)),
  ]);
  const library = new FontLibrary(FALLBACK.family);
  const loaded = files.filter((file): file is FontFile => !!file && library.add(file));
  const missing = [...new Set(queries.map((q) => q.family))].filter((f) => !library.has(f));
  return { library, files: loaded, missing };
}
