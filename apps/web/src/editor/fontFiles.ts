import { faceFromFileName, type Asset, type FontFaceInfo } from "@ttb/core";
import type { Platform } from "@ttb/platform";
import { storeFile } from "./images";

const FONT_TYPES = [".ttf", ".otf", ".woff", ".woff2"];

/** A stored font file and the face it draws. */
export interface PickedFont {
  asset: Asset;
  face: FontFaceInfo;
}

/** Picks font files, stores them as assets and reads each one's family, weight and style. */
export async function pickFonts(platform: Platform): Promise<PickedFont[]> {
  const files = await platform.files.pick({ accept: FONT_TYPES, multiple: true });
  if (files.length === 0) return [];
  const { readFontFace } = await import("./readFontFace");
  return Promise.all(
    files.map(async (f) => ({
      asset: await storeFile(platform, f, "font"),
      face: readFontFace(f.data) ?? faceFromFileName(f.name),
    })),
  );
}
