import { sha256Hex, type Asset } from "@ttb/core";
import type { Platform } from "@ttb/platform";

const IMAGE_TYPES = [".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif"];

async function pixelSize(bytes: Uint8Array, mime: string) {
  try {
    const bmp = await createImageBitmap(
      new Blob([bytes as Uint8Array<ArrayBuffer>], { type: mime }),
    );
    const size = { width: bmp.width, height: bmp.height };
    bmp.close();
    return size;
  } catch {
    return undefined;
  }
}

/** Picks image files and stores them as content-addressed assets. */
export async function pickImages(platform: Platform, multiple = false): Promise<Asset[]> {
  const files = await platform.files.pick({ accept: IMAGE_TYPES, multiple });
  const assets: Asset[] = [];
  for (const f of files) {
    const id = await sha256Hex(f.data);
    if (!(await platform.assets.has(id))) await platform.assets.put(id, f.data);
    const mime = f.type || (f.name.endsWith(".svg") ? "image/svg+xml" : "image/png");
    const px = await pixelSize(f.data, mime);
    assets.push({
      id,
      name: f.name,
      mime,
      size: f.data.length,
      kind: "image",
      ...(px ? { px } : {}),
    });
  }
  return assets;
}
