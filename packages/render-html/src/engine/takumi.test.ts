/// <reference types="node" />
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { toSvgString } from "@ttb/render-svg";
import { locateSource } from "../locate";
import { createTakumiEngine } from "./takumi";
import { PX_PER_MM } from "./types";

const here = dirname(fileURLToPath(import.meta.url));
const packageDir = (name: string) => join(here, "../../node_modules", name);
const wasmBytes = () =>
  Promise.resolve(readFileSync(join(packageDir("@takumi-rs/wasm"), "pkg/takumi_wasm_bg.wasm")));
const font = (subset: string) => ({
  family: "Noto Sans",
  weight: 400,
  italic: false,
  bytes: readFileSync(
    join(packageDir("@fontsource/noto-sans"), `files/noto-sans-${subset}-400-normal.woff2`),
  ),
});

const engine = createTakumiEngine(wasmBytes);
const css = [".ttb-root{width:100%;height:100%;font-family:'Noto Sans';font-size:3mm}"];

describe("Takumi engine", () => {
  it("draws markup as mm-scaled SVG with text as glyph outlines and prefixed ids", async () => {
    await engine.addFonts([font("latin"), font("cyrillic"), font("latin")]);
    const { content, overflow } = await engine.render({
      html: '<div class="ttb-root"><p style="margin:0;width:20mm;background:#f00">Hi Привет</p></div>',
      css,
      width: 63,
      height: 88,
      idPrefix: "c1_",
    });
    const svg = toSvgString(content);
    expect(content.attrs.transform).toBe(`scale(${1 / (PX_PER_MM * 4)})`);
    expect(svg).not.toContain("<text");
    expect(svg).toContain('href="#c1_g0"');
    expect(svg).toContain('id="c1_g0"');
    expect(svg).toMatch(/<rect[^>]*width="302"[^>]*fill="#f00"/);
    expect(overflow).toBe(false);
  });

  it("reports text that runs past its box", async () => {
    const { overflow } = await engine.render({
      html: '<div class="ttb-root"><p style="margin:0;width:10mm;height:4mm">a long line of words that wraps</p></div>',
      css,
      width: 30,
      height: 30,
      idPrefix: "",
    });
    expect(overflow).toBe(true);
  }, 20_000);

  it("lays out boxes and text lines in mm, which locate the tag at a point", async () => {
    const html =
      '<div class="ttb-root"><div data-src-pos="0" style="padding:2mm">' +
      '<p data-src-pos="10" style="margin:0;height:6mm">Title</p>' +
      '<p data-src-pos="40" style="margin:0">Some <b data-src-pos="50">bold</b> text</p></div></div>';
    const { layout } = await engine.render({ html, css, width: 40, height: 30, idPrefix: "" });
    const title = layout.children[0]!.children[0]!;
    expect(title.x).toBeCloseTo(2, 1);
    expect(title.y).toBeCloseTo(2, 1);
    expect(title.height).toBeCloseTo(6, 1);
    expect(title.runs[0]!.text).toBe("Title");
    expect(locateSource(html, layout, { x: 3, y: 3.5 })).toBe(10);
    expect(locateSource(html, layout, { x: 30, y: 5 })).toBe(10);
    const bold = layout.children[0]!.children[1]!.runs.find((r) => r.text === "bold")!;
    const boldAt = { x: 2 + bold.x + bold.width / 2, y: 8 + bold.y + bold.height / 2 };
    expect(locateSource(html, layout, boldAt)).toBe(50);
    expect(locateSource(html, layout, { x: 3, y: 9.5 })).toBe(40);
  });
});
