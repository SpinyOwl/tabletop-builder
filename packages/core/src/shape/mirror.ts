import type { Contour, Mirror, ShapePoint } from "../model/shape";

const ON_AXIS_MM = 1e-6;

type Axis = "x" | "y";

/** Reflects a point and its handles across a vertical (x) or horizontal (y) axis. */
function reflectPoint(p: ShapePoint, axis: Axis, at: number): ShapePoint {
  const flip = <T extends { x: number; y: number }>(q: T): T =>
    axis === "x" ? { ...q, x: 2 * at - q.x } : { ...q, y: 2 * at - q.y };
  const out: ShapePoint = { ...flip(p) };
  // Walking the copy backwards swaps which handle arrives and which leaves.
  delete out.in;
  delete out.out;
  if (p.out) out.in = flip(p.out);
  if (p.in) out.out = flip(p.in);
  return out;
}

const onAxis = (p: ShapePoint, axis: Axis, at: number) => Math.abs(p[axis] - at) < ON_AXIS_MM;

/** One point standing for a point and its reflection that fall on the same spot. */
function joinOnAxis(arriving: ShapePoint, leaving: ShapePoint): ShapePoint {
  const joined: ShapePoint = { ...arriving };
  delete joined.out;
  if (leaving.out) joined.out = leaving.out;
  return joined;
}

/**
 * A chain followed by its reflection walked backwards, closed into a loop;
 * end points that lie on the axis are shared, not repeated.
 */
export function mirrorChain(points: readonly ShapePoint[], axis: Axis, at: number): ShapePoint[] {
  const loop = [...points];
  const back = [...points].reverse().map((p) => reflectPoint(p, axis, at));
  if (onAxis(points.at(-1)!, axis, at)) loop.push(joinOnAxis(loop.pop()!, back.shift()!));
  if (back.length > 0 && onAxis(points[0]!, axis, at)) {
    loop[0] = joinOnAxis(back.pop()!, loop[0]!);
  }
  return [...loop, ...back];
}

/** The full closed point lists of a contour, its mirror copies included. */
export function expandContour(
  contour: Contour,
  mirror: Mirror,
  box: { width: number; height: number },
): ShapePoint[] {
  let points = contour.points;
  if (mirror === "y" || mirror === "xy") points = mirrorChain(points, "y", box.height / 2);
  if (mirror === "x" || mirror === "xy") points = mirrorChain(points, "x", box.width / 2);
  return points;
}
