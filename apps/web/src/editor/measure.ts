import type { TextMeasurer } from "@ttb/render-svg";
import { approximateMeasure } from "@ttb/render-svg";

let ctx2d: CanvasRenderingContext2D | null | undefined;

/** Measures with a 2D canvas: font size in mm is used as px, widths scale linearly. */
export const canvasMeasure: TextMeasurer = (text, font) => {
  if (ctx2d === undefined) {
    try {
      ctx2d = document.createElement("canvas").getContext("2d");
    } catch {
      ctx2d = null;
    }
  }
  if (!ctx2d) return approximateMeasure(text, font);
  // Measure at 100 px for precision, then scale to the requested size.
  ctx2d.font = `${font.italic ? "italic " : ""}${font.weight} 100px "${font.family}", "Noto Sans", sans-serif`;
  const w = ctx2d.measureText(text).width;
  return w ? (w / 100) * font.size : approximateMeasure(text, font);
};
