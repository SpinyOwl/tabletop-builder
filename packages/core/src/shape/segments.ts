import type { ShapePoint } from "../model/shape";
import type { Point, Segment, Subpath } from "../path/types";

const DECIMALS = 3;
const round = (v: number) => String(Math.round(v * 10 ** DECIMALS) / 10 ** DECIMALS);
const xy = (p: Point) => `${round(p.x)} ${round(p.y)}`;
const samePoint = (a: Point, b: Point) => xy(a) === xy(b);

/** The segment from one point to the next: a cubic when either side has a handle. */
function segmentBetween(from: ShapePoint, to: ShapePoint): Segment {
  const end = { x: to.x, y: to.y };
  if (!from.out && !to.in) return { kind: "line", to: end };
  return {
    kind: "cubic",
    c1: from.out ?? { x: from.x, y: from.y },
    c2: to.in ?? end,
    to: end,
  };
}

/** A closed loop of points as a closed subpath. */
export function loopToSubpath(points: readonly ShapePoint[]): Subpath {
  const segments = points.map((p, i) => segmentBetween(p, points[(i + 1) % points.length]!));
  return { start: { x: points[0]!.x, y: points[0]!.y }, segments, closed: true };
}

/** SVG path data of subpaths, coordinates rounded to 0.001 mm. */
export function subpathsToPathData(subpaths: readonly Subpath[]): string {
  return subpaths
    .map((s) => {
      const last = s.segments.at(-1);
      // Z draws the closing straight line itself.
      const closesWithLine = s.closed && last?.kind === "line" && samePoint(last.to, s.start);
      const body = (closesWithLine ? s.segments.slice(0, -1) : s.segments)
        .map((g) => (g.kind === "line" ? `L${xy(g.to)}` : `C${xy(g.c1)} ${xy(g.c2)} ${xy(g.to)}`))
        .join("");
      return `M${xy(s.start)}${body}${s.closed ? "Z" : ""}`;
    })
    .join("");
}
