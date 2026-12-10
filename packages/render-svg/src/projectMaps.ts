import type { Project, RunStyle, Terrain } from "@ttb/core";

/** Lookups a render context takes from the project: icons, keywords, terrains. */
export interface ProjectMaps {
  icons: ReadonlyMap<string, string>;
  keywords: ReadonlyMap<string, RunStyle>;
  terrains: ReadonlyMap<string, Terrain>;
}

export function projectMaps(
  project: Pick<Project, "icons" | "keywords" | "terrains">,
): ProjectMaps {
  return {
    icons: new Map(project.icons.map((i) => [i.code, i.asset])),
    keywords: new Map(project.keywords.map((k) => [k.name, k.style])),
    terrains: new Map(project.terrains.map((t) => [t.id, t])),
  };
}
