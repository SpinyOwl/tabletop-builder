/// <reference types="node" />
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { readFontFace } from "./face";

const sans = join(
  dirname(createRequire(import.meta.url).resolve("@fontsource/noto-sans/package.json")),
  "files",
  "noto-sans-latin-700-italic.woff2",
);
const philosopher = fileURLToPath(
  new URL("../../../../apps/web/src/library/demo/Philosopher-Bold.ttf", import.meta.url),
);
const load = (path: string) => new Uint8Array(readFileSync(path));

/** A TrueType collection (.ttc) holding one font: a 16-byte header, then the font with its table offsets moved. */
function collectionOf(font: Uint8Array): Uint8Array {
  const out = new Uint8Array(16 + font.length);
  out.set(font, 16);
  out.set(new TextEncoder().encode("ttcf"));
  const view = new DataView(out.buffer);
  view.setUint32(4, 0x00010000);
  view.setUint32(8, 1);
  view.setUint32(12, 16);
  for (let i = 0; i < view.getUint16(16 + 4); i++) {
    const offset = 16 + 12 + i * 16 + 8;
    view.setUint32(offset, view.getUint32(offset) + 16);
  }
  return out;
}

describe("font face of a file", () => {
  it("reads family, weight and style from a TrueType file", () => {
    expect(readFontFace(load(philosopher))).toEqual({
      family: "Philosopher",
      weight: 700,
      style: "normal",
    });
  });

  it("reads a compressed WOFF2 file too", () => {
    expect(readFontFace(load(sans))).toEqual({ family: "Noto Sans", weight: 700, style: "italic" });
  });

  it("gives up on a file that is not a font", () => {
    expect(readFontFace(new TextEncoder().encode("not a font at all"))).toBeUndefined();
  });

  it("gives up on a font collection, which has no single face", () => {
    expect(readFontFace(collectionOf(load(philosopher)))).toBeUndefined();
  });
});
