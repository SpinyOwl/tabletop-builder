/**
 * Takumi lays boxes out on whole CSS pixels (0.26 mm), too coarse for print.
 * Drawing everything `factor` times larger and scaling the SVG back keeps
 * edges within 0.26 / factor mm. Absolute lengths are multiplied in the CSS
 * and in style attributes; em, rem and % follow from the scaled root font.
 */
const ABSOLUTE_LENGTH = /(?<![\d.])(-?(?:\d+(?:\.\d*)?|\.\d+)(?:e-?\d+)?)(px|mm|cm|in|pt|pc|q)\b/gi;
const STYLE_ATTR = /(\sstyle=")([^"]*)(")/g;

/** Default root font size of browsers, scaled with the drawing. */
const ROOT_FONT_PX = 16;

export function scaleLengths(css: string, factor: number): string {
  return css.replace(ABSOLUTE_LENGTH, (_m, value: string, unit: string) => {
    const scaled = Number(value) * factor;
    return `${Math.round(scaled * 10_000) / 10_000}${unit}`;
  });
}

export function scaleStyleAttributes(html: string, factor: number): string {
  return html.replace(
    STYLE_ATTR,
    (_m, open: string, style: string, close: string) => open + scaleLengths(style, factor) + close,
  );
}

export function rootFontCss(factor: number): string {
  return `.ttb-root{font-size:${ROOT_FONT_PX * factor}px}`;
}
