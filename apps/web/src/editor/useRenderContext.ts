import { useEffect, useMemo, useState } from "react";
import { translate, type Project } from "@ttb/core";
import { createContext } from "@ttb/render-svg";
import { canvasMeasure } from "./measure";
import { useAssetHrefs } from "./useAssetHrefs";

/** Bumps once web fonts finish loading so text gets re-measured. */
function useFontsLoaded(): number {
  const [generation, setGeneration] = useState(0);
  useEffect(() => {
    void document.fonts?.ready.then(() => setGeneration((v) => v + 1));
  }, []);
  return generation;
}

/** {{t:key}} in the default language until the preview language switch arrives. */
function translatedText(project: Project, key: string): string | undefined {
  const req = { locale: project.defaultLocale, fallback: project.defaultLocale };
  const { value } = translate(project, key, req);
  return value === null ? undefined : String(value);
}

/** Render context for the editor canvas. */
export function useRenderContext(project: Project) {
  const assetHref = useAssetHrefs(project);
  const fontsLoaded = useFontsLoaded();
  const icons = useMemo(
    () => new Map(project.icons.map((i) => [i.code, i.asset])),
    [project.icons],
  );
  const keywords = useMemo(
    () => new Map(project.keywords.map((k) => [k.name, k.style])),
    [project.keywords],
  );
  return useMemo(
    () =>
      createContext({
        target: "editor",
        assetHref,
        icons,
        keywords,
        measure: canvasMeasure,
        idPrefix: `e${fontsLoaded}_`,
        translate: (key) => translatedText(project, key),
      }),
    // assetHref changes identity on every render; asset loading bumps project anyway.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [icons, keywords, fontsLoaded, project.assets, project.tables],
  );
}
