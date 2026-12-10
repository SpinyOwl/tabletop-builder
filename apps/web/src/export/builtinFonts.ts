import type { FontQuery } from "@ttb/export";

/**
 * Font files bundled with the app for exports (Fontsource woff2). The same
 * families as the editor, in the scripts card text is likely to use; each
 * file loads only when an export needs it.
 */
const FILES = import.meta.glob<string>(
  [
    "/node_modules/@fontsource/noto-sans/files/*-{latin,latin-ext,cyrillic,cyrillic-ext}-*.woff2",
    "/node_modules/@fontsource/noto-serif/files/*-{latin,latin-ext,cyrillic,cyrillic-ext}-*.woff2",
    "/node_modules/@fontsource/noto-sans-mono/files/*-{latin,latin-ext,cyrillic,cyrillic-ext}-*.woff2",
  ],
  { query: "?url", import: "default" },
);

const FAMILY_BY_PACKAGE: Record<string, string> = {
  "noto-sans": "Noto Sans",
  "noto-serif": "Noto Serif",
  "noto-sans-mono": "Noto Sans Mono",
};

export interface BuiltinFontFile extends FontQuery {
  load: () => Promise<string>;
}

const FILE_NAME = /@fontsource\/([^/]+)\/files\/.+-(\d{3})-(normal|italic)\.woff2$/;

function parse(path: string, load: () => Promise<string>): BuiltinFontFile | undefined {
  const m = FILE_NAME.exec(path);
  const family = m && FAMILY_BY_PACKAGE[m[1]!];
  return family ? { family, weight: Number(m[2]), italic: m[3] === "italic", load } : undefined;
}

const BUILTIN = Object.entries(FILES).flatMap(([path, load]) => parse(path, load) ?? []);

export const BUILTIN_FAMILIES = new Set(
  Object.values(FAMILY_BY_PACKAGE).map((f) => f.toLowerCase()),
);

/**
 * Bundled files for a face: every script subset of the family in the
 * requested style (upright when it has no italic) and the nearest weight
 * it ships.
 */
export function builtinFiles(query: FontQuery): BuiltinFontFile[] {
  const all = BUILTIN.filter((f) => f.family.toLowerCase() === query.family.toLowerCase());
  const styled = all.filter((f) => f.italic === query.italic);
  const family = styled.length ? styled : all;
  if (!family.length) return [];
  const nearest = family.reduce((best, f) =>
    Math.abs(f.weight - query.weight) < Math.abs(best.weight - query.weight) ? f : best,
  ).weight;
  return family.filter((f) => f.weight === nearest);
}
