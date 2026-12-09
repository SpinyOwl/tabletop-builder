import { strFromU8, strToU8 } from "fflate";
import type { Column, Table } from "../model/data";
import { newId } from "../model/factory";
import { parseProject } from "../model/migrations";
import type { Asset, Project } from "../model/project";
import { createNamer, safeFileName, splitExtension } from "./names";
import { rowsFromCsv, tableToCsv } from "./tableCsv";
import type { AssetBytes, UnpackedProject } from "./ttb";

/**
 * A project as a folder of files: relative path ("decks/Spells.json") → bytes.
 * Layout and rules: docs/file-format.md.
 */
export type ProjectFiles = Map<string, Uint8Array>;

/** App that wrote a project folder, recorded in its manifest. */
export interface Generator {
  name: string;
  version: string;
}

export interface ProjectFolder extends UnpackedProject {
  generator?: Generator;
}

export const MANIFEST_FILE = "project.json";
const ASSET_LIST_FILE = "assets.json";
const ASSET_DIR = "assets";
const TABLE_DIR = "tables";

/** Resources stored one JSON file each, named after the resource. */
const RESOURCE_DIRS = {
  components: "components",
  decks: "decks",
  printProfiles: "print-profiles",
} as const;

/** Resources stored together in one JSON file. */
const LIST_FILES = {
  variables: "variables.json",
  icons: "icons.json",
  keywords: "keywords.json",
  fonts: "fonts.json",
} as const;

type AssetEntry = Asset & { file: string };

const encodeJson = (value: unknown) => strToU8(JSON.stringify(value, null, 2) + "\n");

function fileBase(namer: ReturnType<typeof createNamer>, item: { name: string; id: string }) {
  return namer(safeFileName(item.name, item.id));
}

function writeResources(files: ProjectFiles, dir: string, items: { name: string; id: string }[]) {
  const namer = createNamer();
  for (const item of items) files.set(`${dir}/${fileBase(namer, item)}.json`, encodeJson(item));
}

function writeTables(files: ProjectFiles, project: Project) {
  const namer = createNamer();
  for (const table of project.tables) {
    const base = `${TABLE_DIR}/${fileBase(namer, table)}`;
    const { rows: _rows, ...settings } = table;
    files.set(`${base}.json`, encodeJson(settings));
    files.set(`${base}.csv`, strToU8(tableToCsv(table, project)));
  }
}

function writeAssets(files: ProjectFiles, assets: Asset[], bytes: AssetBytes) {
  const namer = createNamer();
  const entries: AssetEntry[] = assets.map((asset) => {
    const file = namer(...splitExtension(safeFileName(asset.name, asset.id)));
    const data = bytes.get(asset.id);
    if (data) files.set(`${ASSET_DIR}/${file}`, data);
    return { ...asset, file };
  });
  files.set(ASSET_LIST_FILE, encodeJson(entries));
}

/** Splits a project into the files of its folder. */
export function writeProjectFolder(
  project: Project,
  assets: AssetBytes,
  generator: Generator,
): ProjectFiles {
  const files: ProjectFiles = new Map();
  const {
    schemaVersion,
    components,
    decks,
    printProfiles,
    tables: _tables,
    assets: assetList,
    variables,
    icons,
    keywords,
    fonts,
    ...manifest
  } = project;
  files.set(MANIFEST_FILE, encodeJson({ schemaVersion, generator, ...manifest }));
  writeResources(files, RESOURCE_DIRS.components, components);
  writeResources(files, RESOURCE_DIRS.decks, decks);
  writeResources(files, RESOURCE_DIRS.printProfiles, printProfiles);
  writeTables(files, project);
  const lists = { variables, icons, keywords, fonts };
  for (const key of Object.keys(LIST_FILES) as (keyof typeof LIST_FILES)[]) {
    files.set(LIST_FILES[key], encodeJson(lists[key]));
  }
  writeAssets(files, assetList, assets);
  return files;
}

function readJson(files: ProjectFiles, path: string): unknown {
  const bytes = files.get(path);
  return bytes ? JSON.parse(strFromU8(bytes)) : undefined;
}

/** Paths of the files directly inside `dir` with `extension`, sorted. */
function listDir(files: ProjectFiles, dir: string, extension: string): string[] {
  const prefix = `${dir}/`;
  return [...files.keys()]
    .filter((p) => p.startsWith(prefix) && p.endsWith(extension) && !p.includes("/", prefix.length))
    .sort();
}

/**
 * Paths in `files` that belong to the project. Anything else in the folder
 * (README, notes, images not in assets.json) is the user's and is left alone.
 */
export function projectPaths(files: ProjectFiles): string[] {
  const assets = ((readJson(files, ASSET_LIST_FILE) ?? []) as AssetEntry[]).map(
    (a) => `${ASSET_DIR}/${a.file}`,
  );
  return [
    MANIFEST_FILE,
    ASSET_LIST_FILE,
    ...Object.values(LIST_FILES),
    ...Object.values(RESOURCE_DIRS).flatMap((dir) => listDir(files, dir, ".json")),
    ...listDir(files, TABLE_DIR, ".json"),
    ...listDir(files, TABLE_DIR, ".csv"),
    ...assets,
  ].filter((path) => files.has(path));
}

function readResources(files: ProjectFiles, dir: string): unknown[] {
  return listDir(files, dir, ".json").map((path) => readJson(files, path));
}

interface Locales {
  locales: string[];
  defaultLocale: string;
}

function readTables(files: ProjectFiles, locales: Locales, makeId: () => string) {
  return listDir(files, TABLE_DIR, ".json").map((path) => {
    const table = readJson(files, path) as Partial<Table>;
    const csv = files.get(path.replace(/\.json$/, ".csv"));
    if (!csv) return table;
    const columns: Column[] = table.columns ?? [];
    return { ...table, rows: rowsFromCsv(strFromU8(csv), columns, locales, makeId) };
  });
}

function readAssets(files: ProjectFiles) {
  const entries = (readJson(files, ASSET_LIST_FILE) ?? []) as AssetEntry[];
  const bytes: AssetBytes = new Map();
  const missing: string[] = [];
  const list = entries.map(({ file, ...asset }) => {
    const data = files.get(`${ASSET_DIR}/${file}`);
    if (data) bytes.set(asset.id, data);
    else missing.push(asset.id);
    return asset;
  });
  return { list, bytes, missing };
}

/**
 * Assembles a project from its folder, then migrates and validates it like
 * any document. Assets listed in assets.json but absent are reported as `missing`.
 */
export function readProjectFolder(
  files: ProjectFiles,
  makeId: () => string = () => newId("row"),
): ProjectFolder {
  const manifest = readJson(files, MANIFEST_FILE) as Record<string, unknown> | undefined;
  if (!manifest) throw new Error(`Not a project folder: ${MANIFEST_FILE} is missing`);
  const { generator, ...head } = manifest;
  const locales: Locales = {
    locales: (head.locales as string[] | undefined) ?? ["en"],
    defaultLocale: (head.defaultLocale as string | undefined) ?? "en",
  };
  const assets = readAssets(files);
  const doc: Record<string, unknown> = {
    ...head,
    components: readResources(files, RESOURCE_DIRS.components),
    decks: readResources(files, RESOURCE_DIRS.decks),
    printProfiles: readResources(files, RESOURCE_DIRS.printProfiles),
    tables: readTables(files, locales, makeId),
    assets: assets.list,
  };
  for (const [key, path] of Object.entries(LIST_FILES)) {
    const value = readJson(files, path);
    if (value !== undefined) doc[key] = value;
  }
  const project = parseProject(doc);
  return {
    project,
    assets: assets.bytes,
    missing: assets.missing,
    ...(generator ? { generator: generator as Generator } : {}),
  };
}
