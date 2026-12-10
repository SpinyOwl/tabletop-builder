import type { PrintProfile, Project } from "@ttb/core";
import { libraryMeasure, libraryOutliner, type FontLibrary } from "@ttb/export";
import { approximateMeasure, createContext, type RenderContext } from "@ttb/render-svg";

/**
 * Base render context of an export: text as curves from the loaded fonts,
 * images as data: URLs, the profile's ink variant. Card fields come later
 * from each card's scope (cardContext).
 */
export function exportContext(
  project: Project,
  profile: Pick<PrintProfile, "variant">,
  fonts: FontLibrary,
  images: ReadonlyMap<string, string>,
  target: "print" | "digital",
): RenderContext {
  return createContext({
    target,
    variant: profile.variant,
    assetHref: (id) => images.get(id),
    icons: new Map(project.icons.map((i) => [i.code, i.asset])),
    keywords: new Map(project.keywords.map((k) => [k.name, k.style])),
    measure: libraryMeasure(fonts, approximateMeasure),
    outline: libraryOutliner(fonts),
    idPrefix: "x",
  });
}
