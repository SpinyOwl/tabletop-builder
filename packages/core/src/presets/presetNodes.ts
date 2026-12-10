import { createNode } from "../model/factory";
import type { Node, TextStyle } from "../model/node";
import { parseRichText } from "../model/richtext";

/** Building blocks shared by component presets. */
export const T = (x: number, y: number, rotate = 0) => ({ x, y, rotate, scaleX: 1, scaleY: 1 });

export const INK = "#1b1b1f";
export const ACCENT = "#34588c";
export const PAPER = "#f4efe4";

/** Text frame position and size in mm: x, y, width, height. */
type Frame = readonly [x: number, y: number, w: number, h: number];

export function text(
  name: string,
  markup: string,
  [x, y, w, h]: Frame,
  style: Partial<TextStyle> = {},
  fit: "none" | "shrink" | "grow" = "shrink",
): Node {
  return createNode({
    type: "text",
    name,
    transform: T(x, y),
    box: { w, h, fit },
    content: parseRichText(markup),
    textStyle: {
      font: "Noto Sans",
      size: 3.2,
      weight: 400,
      fill: INK,
      align: "start",
      valign: "top",
      lineHeight: 1.25,
      letterSpacing: 0,
      ...style,
    },
  });
}

/** Background covering trim + bleed. */
export function background(w: number, h: number, fill: string, bleed = 3): Node {
  return createNode({
    type: "rect",
    name: "Background",
    transform: T(-bleed, -bleed),
    w: w + 2 * bleed,
    h: h + 2 * bleed,
    style: { fill },
  });
}
