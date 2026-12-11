import type { Point, Segment, Subpath } from "./types";

/** Largest distance, in mm, between a curve and the polyline that stands for it. */
export const FLATTEN_TOLERANCE_MM = 0.01;
const MAX_STEPS = 256;

/** Enough straight steps to keep a cubic within the tolerance (bound from its second differences). */
function stepCount(from: Point, s: Extract<Segment, { kind: "cubic" }>, tolerance: number): number {
  const ddx = Math.max(
    Math.abs(from.x - 2 * s.c1.x + s.c2.x),
    Math.abs(s.c1.x - 2 * s.c2.x + s.to.x),
  );
  const ddy = Math.max(
    Math.abs(from.y - 2 * s.c1.y + s.c2.y),
    Math.abs(s.c1.y - 2 * s.c2.y + s.to.y),
  );
  const steps = Math.ceil(Math.sqrt((0.75 * Math.hypot(ddx, ddy)) / tolerance));
  return Math.min(MAX_STEPS, Math.max(1, steps));
}

function cubicPoint(from: Point, s: Extract<Segment, { kind: "cubic" }>, t: number): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return {
    x: a * from.x + b * s.c1.x + c * s.c2.x + d * s.to.x,
    y: a * from.y + b * s.c1.y + c * s.c2.y + d * s.to.y,
  };
}

/** A subpath as a polygon: lines kept, curves replaced by short straight steps. */
export function flattenSubpath(subpath: Subpath, tolerance = FLATTEN_TOLERANCE_MM): Point[] {
  const points: Point[] = [subpath.start];
  let pen = subpath.start;
  for (const segment of subpath.segments) {
    if (segment.kind === "cubic") {
      const steps = stepCount(pen, segment, tolerance);
      for (let i = 1; i < steps; i++) points.push(cubicPoint(pen, segment, i / steps));
    }
    points.push(segment.to);
    pen = segment.to;
  }
  return points;
}
