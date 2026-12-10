import { num } from "@ttb/render-svg";
import type { Size } from "@ttb/core";
import type { CutKind, CutLine } from "./cutlines";
import { flattenPath, type Polyline } from "./flattenPath";

/** DXF layer per kind of line, with its AutoCAD colour index (1 red, 5 blue). */
const LAYERS: Record<CutKind, { name: string; color: number }> = {
  cut: { name: "CUT", color: 1 },
  score: { name: "SCORE", color: 5 },
};

/** Group-code/value pairs, one per line each, as DXF wants them. */
const pairs = (...items: (string | number)[][]) =>
  items.map(([code, value]) => `${code}\n${value}`);

function tables(): string[] {
  const layers = Object.values(LAYERS).flatMap(({ name, color }) =>
    pairs([0, "LAYER"], [2, name], [70, 0], [62, color], [6, "CONTINUOUS"]),
  );
  return [
    ...pairs([0, "SECTION"], [2, "TABLES"]),
    ...pairs([0, "TABLE"], [2, "LTYPE"], [70, 1]),
    ...pairs(
      [0, "LTYPE"],
      [2, "CONTINUOUS"],
      [70, 0],
      [3, "Solid line"],
      [72, 65],
      [73, 0],
      [40, 0],
    ),
    ...pairs([0, "ENDTAB"]),
    ...pairs([0, "TABLE"], [2, "LAYER"], [70, Object.keys(LAYERS).length]),
    ...layers,
    ...pairs([0, "ENDTAB"], [0, "ENDSEC"]),
  ];
}

/** One POLYLINE entity; DXF's y axis points up, so y is flipped against the paper height. */
function polyline(line: Polyline, layer: string, height: number): string[] {
  const { points, closed } = line;
  const first = points[0];
  const last = points.at(-1);
  const repeatsStart = closed && first && last && first.x === last.x && first.y === last.y;
  const vertices = repeatsStart ? points.slice(0, -1) : points;
  return [
    ...pairs([0, "POLYLINE"], [8, layer], [66, 1], [70, closed ? 1 : 0], [10, 0], [20, 0], [30, 0]),
    ...vertices.flatMap((p) =>
      pairs([0, "VERTEX"], [8, layer], [10, num(p.x)], [20, num(height - p.y)], [30, 0]),
    ),
    ...pairs([0, "SEQEND"], [8, layer]),
  ];
}

/**
 * Cut lines as an AutoCAD R12 ASCII DXF in millimetres, which every cutting
 * plotter and laser program reads: layer CUT (red) and SCORE (blue), curves
 * as polylines.
 */
export function cutDxf(lines: readonly CutLine[], paper: Size): string {
  const entities = lines.flatMap((line) =>
    flattenPath(line.d, line.matrix).flatMap((p) =>
      polyline(p, LAYERS[line.kind].name, paper.height),
    ),
  );
  return [
    ...pairs([0, "SECTION"], [2, "HEADER"], [9, "$ACADVER"], [1, "AC1009"]),
    ...pairs(
      [9, "$EXTMIN"],
      [10, 0],
      [20, 0],
      [9, "$EXTMAX"],
      [10, num(paper.width)],
      [20, num(paper.height)],
    ),
    ...pairs([0, "ENDSEC"]),
    ...tables(),
    ...pairs([0, "SECTION"], [2, "ENTITIES"]),
    ...entities,
    ...pairs([0, "ENDSEC"], [0, "EOF"]),
    "",
  ].join("\n");
}
