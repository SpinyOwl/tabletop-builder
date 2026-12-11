import { keywordNames, type Keyword, type Project, type Table, type Terrain } from "@ttb/core";

/** Lookups a render context takes from the project: icons, keywords, terrains, tables. */
export interface ProjectMaps {
  icons: ReadonlyMap<string, string>;
  /** Keyword by its name in any language. */
  keywords: ReadonlyMap<string, Keyword>;
  terrains: ReadonlyMap<string, Terrain>;
  tables: ReadonlyMap<string, Table>;
}

/** Each keyword under every name it has; a keyword's own name wins over another's translation. */
function keywordsByName(keywords: readonly Keyword[]): Map<string, Keyword> {
  const byName = new Map<string, Keyword>();
  for (const k of keywords) for (const name of keywordNames(k).slice(1)) byName.set(name, k);
  for (const k of keywords) byName.set(k.name, k);
  return byName;
}

export function projectMaps(
  project: Pick<Project, "icons" | "keywords" | "terrains" | "tables">,
): ProjectMaps {
  return {
    icons: new Map(project.icons.map((i) => [i.code, i.asset])),
    keywords: keywordsByName(project.keywords),
    terrains: new Map(project.terrains.map((t) => [t.id, t])),
    tables: new Map(project.tables.map((t) => [t.id, t])),
  };
}
