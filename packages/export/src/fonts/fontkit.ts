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
  unitsPerEm: number;
  hasGlyphForCodePoint(codePoint: number): boolean;
  layout(text: string): GlyphRun;
}

/** Parses a TTF, OTF, WOFF or WOFF2 file. */
export const createFont: (data: Uint8Array) => Font = (
  fontkit as { create: (d: Uint8Array) => Font }
).create;
