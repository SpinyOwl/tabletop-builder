import { sha256Hex, type Asset } from "@ttb/core";
import { mimeOf, type PickedFile, type Platform } from "@ttb/platform";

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

/** Stores a picked file in the content-addressed asset store and describes it. */
export async function storeFile(
  platform: Platform,
  file: Pick<PickedFile, "name" | "type" | "data">,
  kind: Asset["kind"],
): Promise<Asset> {
  const id = await sha256Hex(file.data);
  if (!(await platform.assets.has(id))) await platform.assets.put(id, file.data);
  const mime = file.type || mimeOf(file.name);
  return { id, name: file.name, mime, size: file.data.length, kind };
}

/** Picks image files and stores them as content-addressed assets, with their pixel size. */
export async function pickImages(platform: Platform, multiple = false): Promise<Asset[]> {
  const files = await platform.files.pick({ accept: IMAGE_TYPES, multiple });
  return Promise.all(
    files.map(async (f) => {
      const asset = await storeFile(platform, f, "image");
      const px = await pixelSize(f.data, asset.mime);
      return px ? { ...asset, px } : asset;
    }),
  );
}
