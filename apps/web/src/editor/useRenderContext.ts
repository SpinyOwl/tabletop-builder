import { useEffect, useMemo, useState } from "react";
import { projectVariable, translate, type Project, type Resolved } from "@ttb/core";
import { createContext, projectMaps } from "@ttb/render-svg";
import { useHtmlBlocks } from "../html/useHtmlBlocks";
import { canvasMeasure } from "./measure";
import { useAssetHrefs } from "./useAssetHrefs";
import { useProjectFonts } from "./useProjectFonts";

/** Bumps once web fonts finish loading so text gets re-measured. */
export function useFontsLoaded(): number {
  const [generation, setGeneration] = useState(0);
  useEffect(() => {
    void document.fonts?.ready.then(() => setGeneration((v) => v + 1));
  }, []);
  return generation;
}

function textOf(resolved: Resolved | undefined): string | undefined {
  return resolved && resolved.value !== null ? String(resolved.value) : undefined;
}

/** Field and {{t:key}} lookups in the default language until the preview language switch arrives. */
function lookups(project: Project) {
  const req = { locale: project.defaultLocale, fallback: project.defaultLocale };
  return {
    resolveField: (name: string) => textOf(projectVariable(project, name, req)),
    translate: (key: string) => textOf(translate(project, key, req)),
  };
}

/**
 * Render context for the editor canvas. Several renders on one page (e.g.
 * library thumbnails) need distinct `idPrefix`es so their defs don't clash.
 */
export function useRenderContext(project: Project, idPrefix = "e") {
  const assetHref = useAssetHrefs(project);
  const fontsLoaded = useFontsLoaded() + useProjectFonts(project);
  const { htmlBlock, generation } = useHtmlBlocks(project);
  const { icons, keywords, terrains, tables } = project;
  const maps = useMemo(
    () => projectMaps({ icons, keywords, terrains, tables }),
    [icons, keywords, terrains, tables],
  );
  return useMemo(
    () =>
      createContext({
        target: "editor",
        assetHref,
        ...maps,
        measure: canvasMeasure,
        idPrefix: `${idPrefix}${fontsLoaded}_`,
        htmlBlock,
        ...lookups(project),
      }),
    // assetHref changes identity on every render; asset loading bumps project anyway.
    // Markup edits change html blocks: the context changes at once so renders
    // ask for the new blocks, and again (`generation`) once they are drawn.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      maps,
      fontsLoaded,
      idPrefix,
      project.assets,
      project.tables,
      project.variables,
      project.markups,
      project.stylesheets,
      htmlBlock,
      generation,
    ],
  );
}
