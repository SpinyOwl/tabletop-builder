import { h, num, type SvgEl } from "@ttb/render-svg";
import type { Sheet } from "./imposition";
import { tileId, type Tile } from "./tiling";

const INK = "#2f5486";
const LABEL_SIZE = 4;
/** Registration triangle: height and half width, mm. */
const ARROW = { h: 2.4, w: 1.4 };

/** The tile's region on the paper. */
function regionBox(sheet: Sheet, tile: Tile) {
  const { x, y } = sheet.placements[0]!;
  const { region } = tile;
  return { x: x + region.x, y: y + region.y, width: region.width, height: region.height };
}

function hatch(id: string): SvgEl {
  return h(
    "pattern",
    { id, width: 3, height: 3, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" },
    h("path", { d: "M0 0V3", stroke: INK, "stroke-width": 0.5, opacity: 0.5 }),
  );
}

/** Text centred at (x, y), turned by `rotate` degrees. */
function label(x: number, y: number, text: string, rotate = 0): SvgEl {
  return h(
    "text",
    {
      x: num(x),
      y: num(y),
      "font-size": LABEL_SIZE,
      "font-family": "Noto Sans, sans-serif",
      "font-weight": 600,
      fill: INK,
      "text-anchor": "middle",
      "dominant-baseline": "central",
      transform: rotate ? `rotate(${rotate} ${num(x)} ${num(y)})` : undefined,
    },
    text,
  );
}

/** A small triangle in the margin pointing at (x, y) from direction (dx, dy). */
function arrowAt(x: number, y: number, dx: number, dy: number): SvgEl {
  const bx = x + dx * ARROW.h;
  const by = y + dy * ARROW.h;
  const d = `M${num(x)} ${num(y)}L${num(bx - dy * ARROW.w)} ${num(by + dx * ARROW.w)}L${num(bx + dy * ARROW.w)} ${num(by - dx * ARROW.w)}Z`;
  return h("path", { d, fill: INK });
}

/** Glue strip along the right edge: hatched, naming the tile laid over it, with arrows where its edge lands. */
function rightGlue(box: ReturnType<typeof regionBox>, tile: Tile, fill: string): SvgEl[] {
  const w = tile.glue.right;
  if (!w) return [];
  const x = box.x + box.width - w;
  const next = tileId(tile.row, tile.column + 1);
  return [
    h("rect", { x: num(x), y: num(box.y), width: w, height: num(box.height), fill }),
    label(x + w / 2, box.y + box.height / 2, `${next} →`, 90),
    arrowAt(x, box.y - 0.5, 0, -1),
    arrowAt(x, box.y + box.height + 0.5, 0, 1),
  ];
}

/** Glue strip along the bottom edge, the same way. */
function bottomGlue(box: ReturnType<typeof regionBox>, tile: Tile, fill: string): SvgEl[] {
  const w = tile.glue.bottom;
  if (!w) return [];
  const y = box.y + box.height - w;
  const below = tileId(tile.row + 1, tile.column);
  return [
    h("rect", { x: num(box.x), y: num(y), width: num(box.width), height: w, fill }),
    label(box.x + box.width / 2, y + w / 2, `${below} ↓`),
    arrowAt(box.x - 0.5, y, -1, 0),
    arrowAt(box.x + box.width + 0.5, y, 1, 0),
  ];
}

/**
 * What a tile prints besides the art: glue strips (hatched, covered by the
 * neighbour they name), registration arrows where the neighbour's cut edge
 * lands, and the tile's name in the top margin.
 */
export function tileMarks(sheet: Sheet, tile: Tile, idPrefix: string): SvgEl {
  const box = regionBox(sheet, tile);
  const patternId = `${idPrefix}glue`;
  const fill = `url(#${patternId})`;
  return h(
    "g",
    { class: "tile-marks" },
    h("defs", {}, hatch(patternId)),
    ...rightGlue(box, tile, fill),
    ...bottomGlue(box, tile, fill),
    label(box.x + box.width / 2, Math.max(LABEL_SIZE / 2, box.y - 2.5), tile.id),
  );
}
