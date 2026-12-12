import { faceFromStyleName, type FontFaceInfo } from "@ttb/core";
import { createFont, type Font } from "./fontkit";

/**
 * Family, weight and style a font file declares in its own tables (TTF, OTF,
 * WOFF, WOFF2); undefined when the file can't be parsed.
 */
export function readFontFace(data: Uint8Array): FontFaceInfo | undefined {
  try {
    return faceOf(createFont(data));
  } catch {
    // Not a font fontkit knows, a collection, or a broken table (fontkit reads
    // tables lazily): the caller falls back to the file name.
    return undefined;
  }
}

function faceOf(font: Font): FontFaceInfo | undefined {
  const family = font.getName("preferredFamily") ?? font.familyName;
  if (!family) return undefined;
  const os2 = font["OS/2"];
  const face = os2
    ? { weight: os2.usWeightClass, style: os2.fsSelection.italic ? "italic" : "normal" }
    : faceFromStyleName(font.subfamilyName);
  return { family, ...face } as FontFaceInfo;
}
