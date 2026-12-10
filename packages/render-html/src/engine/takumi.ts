import init, { Renderer, type InitInput } from "@takumi-rs/wasm";
import { rootFontCss, scaleLengths, scaleStyleAttributes } from "./lengths";
import { overflows, type MeasuredBox } from "./overflow";
import { svgToGroup } from "./svgTree";
import {
  PX_PER_MM,
  type HtmlEngine,
  type HtmlFont,
  type HtmlRenderRequest,
  type LayoutBox,
} from "./types";

/** Where the wasm module comes from: a URL in the browser, bytes in Node. */
export type WasmSource = () => Promise<InitInput>;

/** Drawing scale against Takumi's whole-pixel layout: 4 → edges within 0.07 mm. */
const RESOLUTION = 4;
const PX_PER_UNIT = PX_PER_MM * RESOLUTION;
/** Text may pass its box by this much before it counts as overflow. */
const OVERFLOW_SLACK_MM = 0.2;

/** What Takumi measures: boxes placed by a transform from the viewport origin. */
interface MeasuredNode extends MeasuredBox {
  transform: readonly number[];
  runs: { text: string; x: number; y: number; width: number; height: number }[];
  children: MeasuredNode[];
}

/** The measured tree in mm; Takumi's transforms are absolute, runs relative to their box. */
function toLayout(node: MeasuredNode): LayoutBox {
  const mm = (px: number) => px / PX_PER_UNIT;
  return {
    x: mm(node.transform[4] ?? 0),
    y: mm(node.transform[5] ?? 0),
    width: mm(node.width),
    height: mm(node.height),
    runs: node.runs.map((r) => ({
      text: r.text,
      x: mm(r.x),
      y: mm(r.y),
      width: mm(r.width),
      height: mm(r.height),
    })),
    children: node.children.map(toLayout),
  };
}

const fontKey = (f: HtmlFont) => `${f.family}|${f.weight}|${f.italic}|${f.bytes.byteLength}`;

/**
 * HtmlEngine on Takumi (wasm). The module loads on the first call, so apps
 * without HTML blocks never download it.
 */
export function createTakumiEngine(wasm: WasmSource): HtmlEngine {
  let renderer: Promise<Renderer> | undefined;
  const registered = new Set<string>();
  const ready = () =>
    (renderer ??= wasm()
      .then((module_or_path) => init({ module_or_path }))
      .then(() => new Renderer()));

  return {
    async addFonts(fonts: readonly HtmlFont[]) {
      const r = await ready();
      for (const font of fonts) {
        const key = fontKey(font);
        if (registered.has(key)) continue;
        registered.add(key);
        await r.registerFont({
          name: font.family,
          data: font.bytes,
          weight: font.weight,
          style: font.italic ? "italic" : "normal",
        });
      }
    },

    async render({ html, css, width, height, idPrefix }: HtmlRenderRequest) {
      const r = await ready();
      // The viewport is whole pixels; the root gets the exact size.
      const root = `.ttb-root{width:${width}mm;height:${height}mm}`;
      const options = {
        width: Math.ceil(width * PX_PER_UNIT),
        height: Math.ceil(height * PX_PER_UNIT),
        css: [rootFontCss(RESOLUTION), ...css, root].map((c) => scaleLengths(c, RESOLUTION)),
      };
      const source = scaleStyleAttributes(html, RESOLUTION);
      const [svg, measured] = await Promise.all([
        r.renderSvg(source, options),
        r.measure(source, options),
      ]);
      return {
        content: svgToGroup(svg, idPrefix, 1 / PX_PER_UNIT),
        overflow: overflows(measured, OVERFLOW_SLACK_MM * PX_PER_UNIT),
        layout: toLayout(measured as MeasuredNode),
      };
    },
  };
}
