import { h, num, type SvgEl } from "@ttb/render-svg";
import type { Sheet } from "./imposition";
import type { Tile } from "./tiling";

/** The map on an assembly sheet: every tile of the component, drawn at `scale`. */
export interface AssemblyMap {
  tiles: Tile[];
  scale: number;
}

/** Words on the assembly page, in the export's language. */
export interface AssemblyText {
  title: string;
  steps: string[];
}

const INK = "#2f5486";
const MAP_TOP = 30;
const SIDE = 20;
/** Share of the paper height the map may take. */
const MAP_HEIGHT = 0.6;

/**
 * An assembly sheet for one tiled component: the whole component scaled into
 * the upper part of the tiles' paper, to be drawn with its tile grid.
 */
export function assemblySheet(tileSheets: readonly Sheet[]): Sheet {
  const first = tileSheets[0]!;
  const { paper, trim, bleed } = first;
  const full = { width: trim.width + 2 * bleed, height: trim.height + 2 * bleed };
  const scale = Math.min(
    (paper.width - 2 * SIDE) / full.width,
    (paper.height * MAP_HEIGHT) / full.height,
  );
  const x = (paper.width - full.width * scale) / 2 + bleed * scale;
  const y = MAP_TOP + bleed * scale;
  const item = first.placements[0]!.item;
  const tiles = tileSheets.flatMap((s) => (s.tile ? [s.tile] : []));
  return {
    paper,
    trim,
    bleed,
    columns: 1,
    rows: 1,
    placements: [{ item, column: 0, row: 0, x, y }],
    assembly: { tiles, scale },
  };
}

function text(
  x: number,
  y: number,
  value: string,
  size: number,
  attrs: Record<string, string | number> = {},
): SvgEl {
  return h(
    "text",
    {
      x: num(x),
      y: num(y),
      "font-size": size,
      "font-family": "Noto Sans, sans-serif",
      fill: "#1b1e23",
      ...attrs,
    },
    value,
  );
}

/** The tile grid over the scaled component, each tile named. */
function tileGrid(sheet: Sheet, map: AssemblyMap): SvgEl[] {
  const { x, y } = sheet.placements[0]!;
  return map.tiles.flatMap(({ id, region }) => {
    const rx = x + region.x * map.scale;
    const ry = y + region.y * map.scale;
    const w = region.width * map.scale;
    const hgt = region.height * map.scale;
    return [
      h("rect", {
        x: num(rx),
        y: num(ry),
        width: num(w),
        height: num(hgt),
        fill: "none",
        stroke: INK,
        "stroke-width": 0.4,
      }),
      text(rx + w / 2, ry + hgt / 2, id, 9, {
        "text-anchor": "middle",
        "dominant-baseline": "central",
        "font-weight": 700,
        fill: INK,
      }),
    ];
  });
}

const STEP_SIZE = 4.2;
const STEP_LINE = 5.6;

/** Splits `value` into lines of at most `chars` characters, at spaces. */
export function wrapWords(value: string, chars: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of value.split(/\s+/).filter(Boolean)) {
    if (line && line.length + 1 + word.length > chars) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  return line ? [...lines, line] : lines;
}

/** Title above the map, numbered steps under it, wrapped to the paper. */
function assemblyWords(sheet: Sheet, words: AssemblyText): SvgEl[] {
  const { paper, trim, bleed, placements } = sheet;
  const scale = sheet.assembly!.scale;
  let y = placements[0]!.y + (trim.height + bleed) * scale + 12;
  // Average glyph width is about half the font size.
  const chars = Math.floor((paper.width - 2 * SIDE) / (STEP_SIZE * 0.52));
  const steps = words.steps.flatMap((step, i) => {
    const lines = wrapWords(`${i + 1}. ${step}`, chars).map((line) => {
      const el = text(SIDE, y, line, STEP_SIZE);
      y += STEP_LINE;
      return el;
    });
    y += STEP_LINE * 0.4;
    return lines;
  });
  return [
    text(paper.width / 2, 18, words.title, 7, { "text-anchor": "middle", "font-weight": 700 }),
    ...steps,
  ];
}

/** Everything an assembly sheet draws over its scaled art. */
export function assemblyOverlay(sheet: Sheet, words: AssemblyText | undefined): SvgEl {
  return h(
    "g",
    { class: "assembly" },
    ...tileGrid(sheet, sheet.assembly!),
    ...(words ? assemblyWords(sheet, words) : []),
  );
}
