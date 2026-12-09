import { sha256Hex } from "./hash";
import type { UnpackedProject } from "./ttb";

/**
 * Re-keys assets whose bytes no longer match their id, e.g. an image edited
 * in the project folder: the asset and every reference to it get the new
 * SHA-256, and its size is updated.
 */
export async function rehashAssets(unpacked: UnpackedProject): Promise<UnpackedProject> {
  let json = JSON.stringify(unpacked.project);
  const assets = new Map<string, Uint8Array>();
  for (const [id, bytes] of unpacked.assets) {
    const hash = await sha256Hex(bytes);
    assets.set(hash, bytes);
    // Ids are 64 hex digits, so a quoted id matches nothing but references to it.
    if (hash !== id) json = json.replaceAll(`"${id}"`, `"${hash}"`);
  }
  const project = JSON.parse(json) as UnpackedProject["project"];
  for (const asset of project.assets) {
    const bytes = assets.get(asset.id);
    if (bytes) asset.size = bytes.length;
  }
  return { ...unpacked, project, assets };
}
