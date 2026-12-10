import init, { Renderer, type InitInput } from "@takumi-rs/wasm";
import { rootFontCss, scaleLengths, scaleStyleAttributes } from "./lengths";
import { overflows, type MeasuredBox } from "./overflow";
import { svgToGroup } from "./svgTree";
import { PX_PER_MM, type HtmlEngine, type HtmlFont, type HtmlRenderRequest } from "./types";

/** Where the wasm module comes from: a URL in the browser, bytes in Node. */
export type WasmSource = () => Promise<InitInput>;

/** Drawing scale against Takumi's whole-pixel layout: 4 → edges within 0.07 mm. */
const RESOLUTION = 4;
const PX_PER_UNIT = PX_PER_MM * RESOLUTION;
/** Text may pass its box by this much before it counts as overflow. */
const OVERFLOW_SLACK_MM = 0.2;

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
        overflow: overflows(measured as MeasuredBox, OVERFLOW_SLACK_MM * PX_PER_UNIT),
      };
    },
  };
}
