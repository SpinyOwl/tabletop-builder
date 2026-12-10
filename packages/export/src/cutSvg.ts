import { h, num, type SvgEl } from "@ttb/render-svg";
import type { Size } from "@ttb/core";
import type { CutKind, CutLine } from "./cutlines";

/** 0.25 pt hairline, as cutter programs expect. */
const LINE_WIDTH = 0.088;

const STYLE: Record<CutKind, Record<string, string>> = {
  cut: { stroke: "#e4002b" },
  score: { stroke: "#0057b8", "stroke-dasharray": "2 1" },
};

function layer(kind: CutKind, lines: readonly CutLine[]): SvgEl | null {
  const own = lines.filter((l) => l.kind === kind);
  if (!own.length) return null;
  return h(
    "g",
    { id: kind, fill: "none", "stroke-width": LINE_WIDTH, ...STYLE[kind] },
    ...own.map((l) => h("path", { d: l.d, transform: `matrix(${l.matrix.map(num).join(" ")})` })),
  );
}

/**
 * A sheet's cut lines alone, at paper size in mm: cuts red, scores blue
 * dashed, each kind in its own group. Saved as `.cut.svg` and drawn as the
 * cut page that follows the sheet in the PDF.
 */
export function cutSheetSvg(lines: readonly CutLine[], paper: Size): SvgEl {
  const { width, height } = paper;
  return h(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      width: `${num(width)}mm`,
      height: `${num(height)}mm`,
      viewBox: `0 0 ${num(width)} ${num(height)}`,
    },
    layer("cut", lines),
    layer("score", lines),
  );
}
