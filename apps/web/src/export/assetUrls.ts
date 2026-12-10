import type { Project } from "@ttb/core";
import type { AssetStore } from "@ttb/platform";

const CHUNK = 0x8000;

function base64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

/**
 * The project's images as data: URLs by asset id. Exports embed them
 * because blob: URLs don't load inside rasterised SVG or the PDF writer.
 */
export async function assetDataUrls(
  project: Project,
  assets: AssetStore,
): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  for (const asset of project.assets) {
    if (asset.kind !== "image") continue;
    const bytes = await assets.get(asset.id);
    if (bytes) urls.set(asset.id, `data:${asset.mime};base64,${base64(bytes)}`);
  }
  return urls;
}
