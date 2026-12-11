import { useMemo } from "react";
import { addAsset, addUploadedFont, type Asset } from "@ttb/core";
import type { Platform } from "@ttb/platform";
import { usePlatform } from "../platform/context";
import { useProjectStore } from "../state/context";
import type { ProjectStoreHook } from "../state/projectStore";
import { pickFonts } from "../editor/fontFiles";
import { pickImages } from "../editor/images";

/** Value of a select option that uploads a file instead of picking a listed one. */
export const UPLOAD_OPTION = "\u0000upload";

const inFolder = (asset: Asset, folder: string | undefined): Asset =>
  folder ? { ...asset, folder } : asset;

/**
 * Uploads of pictures and font files into the project's «Images and fonts»,
 * optionally into one of its folders. Each resolves to what was added.
 */
export function useUploads() {
  const platform = usePlatform();
  const store = useProjectStore();
  return useMemo(() => uploadsFor(platform, store), [platform, store]);
}

function uploadsFor(platform: Platform, store: ProjectStoreHook) {
  /** `multiple` false picks one picture, e.g. for a single table cell. */
  const uploadImages = async (folder?: string, multiple = true): Promise<Asset[]> => {
    const assets = (await pickImages(platform, multiple)).map((a) => inFolder(a, folder));
    if (assets.length) store.getState().update((d) => assets.forEach((a) => addAsset(d, a)));
    return assets;
  };
  /** Resolves to the families of the uploaded faces. */
  const uploadFonts = async (folder?: string): Promise<string[]> => {
    const fonts = await pickFonts(platform);
    if (fonts.length) {
      store.getState().update((d) => {
        for (const { asset, face } of fonts) addUploadedFont(d, inFolder(asset, folder), face);
      });
    }
    return fonts.map((f) => f.face.family);
  };
  return { uploadImages, uploadFonts };
}
