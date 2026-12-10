/// <reference types="node" />
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { approximateMeasure } from "@ttb/render-svg";
import { FontLibrary } from "./library";
import { libraryMeasure, libraryOutliner } from "./outline";

const files = join(
  dirname(createRequire(import.meta.url).resolve("@fontsource/noto-sans/package.json")),
  "files",
);
const load = (name: string) => new Uint8Array(readFileSync(join(files, name)));

function library() {
  const lib = new FontLibrary();
  for (const script of ["latin", "cyrillic"]) {
    lib.add({
      family: "Noto Sans",
      weight: 400,
      italic: false,
      bytes: load(`noto-sans-${script}-400-normal.woff2`),
    });
    lib.add({
      family: "Noto Sans",
      weight: 700,
      italic: false,
      bytes: load(`noto-sans-${script}-700-normal.woff`),
    });
  }
  return lib;
}

const spec = { family: "Noto Sans", size: 10, weight: 400, italic: false };

describe("FontLibrary", () => {
  it("reads a single font that comes with a PostScript name, as system fonts do", () => {
    const lib = new FontLibrary();
    const bytes = load("noto-sans-latin-400-normal.woff");
    expect(
      lib.add({ family: "Sys", weight: 400, italic: false, bytes, postscriptName: "Sys-Regular" }),
    ).toBe(true);
    expect(lib.has("Sys")).toBe(true);
  });

  it("picks the file that has the glyph and the nearest weight", () => {
    const lib = library();
    const latin = lib.fontFor(spec, "A".codePointAt(0)!);
    const cyrillic = lib.fontFor(spec, "Ж".codePointAt(0)!);
    expect(latin).toBeDefined();
    expect(cyrillic).toBeDefined();
    expect(latin).not.toBe(cyrillic);
    expect(lib.fontFor({ ...spec, weight: 600 }, 65)).toBe(
      lib.fontFor({ ...spec, weight: 700 }, 65),
    );
  });

  it("falls back to Noto Sans for unknown families and skips broken files", () => {
    const lib = library();
    expect(lib.fontFor({ ...spec, family: "Missing" }, 65)).toBe(lib.fontFor(spec, 65));
    expect(
      lib.add({ family: "X", weight: 400, italic: false, bytes: new Uint8Array([1, 2, 3]) }),
    ).toBe(false);
    expect(lib.has("x")).toBe(false);
  });
});

describe("libraryOutliner", () => {
  it("outlines mixed-script text in mm from the baseline", () => {
    const d = libraryOutliner(library())("Fire Жук", spec, 0)!;
    expect(d.startsWith("M")).toBe(true);
    expect(d).toContain("Z");
    const numbers = [...d.matchAll(/-?\d+(\.\d+)?/g)].map((m) => Number(m[0]));
    const ys = numbers.filter((_, i) => i % 2 === 1);
    // glyphs sit on the baseline: caps rise about 0.7 em above it (negative y)
    expect(Math.min(...ys)).toBeGreaterThan(-12);
    expect(Math.max(...ys)).toBeLessThan(3);
  });

  it("gives nothing when no file has a glyph", () => {
    expect(libraryOutliner(library())("ok 😀", spec, 0)).toBeUndefined();
  });

  it("measures the same advance the outlines use, plus letter spacing", () => {
    const measure = libraryMeasure(library(), approximateMeasure);
    const w = measure("Жук", spec);
    expect(w).toBeGreaterThan(10);
    expect(w).toBeLessThan(25);
    expect(measure("😀", spec)).toBe(approximateMeasure("😀", spec));
  });
});
