// @ts-expect-error -- fontkit 3 ships no type declarations; the part used is typed below.
import * as fontkit from "fontkit";

export interface PathCommand {
  command: "moveTo" | "lineTo" | "quadraticCurveTo" | "bezierCurveTo" | "closePath";
  args: number[];
}
export interface Glyph {
  path: { commands: PathCommand[] };
}
export interface GlyphPosition {
  xAdvance: number;
  yAdvance: number;
  xOffset: number;
  yOffset: number;
}
export interface GlyphRun {
  glyphs: Glyph[];
  positions: GlyphPosition[];
  advanceWidth: number;
}
export interface Font {
  familyName: string;
  subfamilyName: string;
  /** A name-table string, e.g. "preferredFamily"; null when the font has none. */
  getName(key: string): string | null;
  "OS/2"?: { usWeightClass: number; fsSelection: { italic: boolean } };
  unitsPerEm: number;
  hasGlyphForCodePoint(codePoint: number): boolean;
  layout(text: string): GlyphRun;
}

const create = (fontkit as { create: (d: Uint8Array, postscriptName?: string) => Font }).create;

/** A TrueType collection (.ttc) starts with the tag "ttcf". */
const isCollection = (data: Uint8Array) => String.fromCharCode(...data.subarray(0, 4)) === "ttcf";

/**
 * Parses a TTF, OTF, WOFF or WOFF2 file, or the named face of a collection
 * (TTC). The name is used only for collections: fontkit reads it as a
 * variation of a single font.
 */
export function createFont(data: Uint8Array, postscriptName?: string): Font {
  return create(data, isCollection(data) ? postscriptName : undefined);
}
