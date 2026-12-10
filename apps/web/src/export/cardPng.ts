import { safeFileName, type CardScope, type Component, type Project } from "@ttb/core";
import { bundleFiles, cardImageFiles, fontQueries, type Download } from "@ttb/export";
import type { AssetStore } from "@ttb/platform";
import { assetDataUrls } from "./assetUrls";
import { exportContext } from "./exportContext";
import { loadFontLibrary } from "./fontLibrary";
import { writeFiles } from "./rasterize";

const DEFAULT_DPI = 300;

/**
 * One card face as a PNG, drawn like the "card PNGs" export: real fonts,
 * no bleed, at the first print profile's DPI and ink.
 */
export async function cardPng(
  project: Project,
  component: Component,
  scope: CardScope,
  name: string,
  assets: AssetStore,
): Promise<Download> {
  const profile = project.printProfiles[0];
  const fonts = await loadFontLibrary(project, fontQueries([component]), assets);
  const images = await assetDataUrls(project, assets);
  const base = exportContext(
    project,
    { variant: profile?.variant ?? "full" },
    fonts.library,
    images,
    "digital",
  );
  const set = {
    locale: scope.req.locale,
    cards: [{ component, scope, name: safeFileName(name, "card") }],
  };
  const files = cardImageFiles(set, base, profile?.dpi ?? DEFAULT_DPI);
  return bundleFiles(await writeFiles(files), name)!;
}
