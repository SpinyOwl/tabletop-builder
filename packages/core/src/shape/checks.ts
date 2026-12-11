import type { CustomShape, ShapePoint } from "../model/shape";
import type { Template } from "../model/template";
import { outlinePath } from "../outline";
import { pathPolygons } from "../path/offset";
import type { Point } from "../path/types";
import { customShapePath } from "./customPath";
import { expandContour } from "./mirror";

/** A problem of a template's custom outline that would spoil the cut. */
export type ShapeIssue =
  | { kind: "noArea"; contour: number }
  | { kind: "selfCrossing"; contour: number }
  | { kind: "radiusTooLarge"; contour: number; point: number }
  | { kind: "safeAreaEmpty" }
  | { kind: "asymmetricBack" };

const MIN_AREA_MM2 = 0.01;
const SYMMETRY_TOLERANCE_MM = 0.1;

function signedArea(polygon: readonly Point[]): number {
  let sum = 0;
  polygon.forEach((p, i) => {
    const q = polygon[(i + 1) % polygon.length]!;
    sum += p.x * q.y - q.x * p.y;
  });
  return sum / 2;
}

function cross(o: Point, a: Point, b: Point): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

/** True when two segments cross properly (touching ends don't count). */
function segmentsCross(a: Point, b: Point, c: Point, d: Point): boolean {
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

/** Past this many corners the quadratic crossing test is skipped (imported art). */
const MAX_CROSSING_CHECK_POINTS = 2000;

function crossesItself(polygon: readonly Point[]): boolean {
  const n = polygon.length;
  if (n > MAX_CROSSING_CHECK_POINTS) return false;
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const [a, b] = [polygon[i]!, polygon[(i + 1) % n]!];
      if (segmentsCross(a, b, polygon[j]!, polygon[(j + 1) % n]!)) return true;
    }
  return false;
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Unit vector from a point to the first of the candidates that is not on it. */
function directionTo(p: Point, candidates: readonly (Point | undefined)[]): Point | undefined {
  for (const c of candidates) {
    const length = c ? distance(p, c) : 0;
    if (c && length > 1e-9) return { x: (c.x - p.x) / length, y: (c.y - p.y) / length };
  }
  return undefined;
}

/** How far rounding cuts into each side of a corner: the radius over the tangent of half its angle, as fillet.ts rounds it. */
function cornerCut(p: ShapePoint, prev: ShapePoint, next: ShapePoint): number {
  const u = directionTo(p, [p.in, prev.out, prev]);
  const v = directionTo(p, [p.out, next.in, next]);
  if (!u || !v) return 0;
  const angle = Math.acos(Math.max(-1, Math.min(1, u.x * v.x + u.y * v.y)));
  if (angle < 1e-3 || angle > Math.PI - 1e-3) return 0;
  return p.radius / Math.tan(angle / 2);
}

/** Rounding can't use more than half of either side of a corner: a sharp corner needs more of them. */
function oversizedCorners(points: readonly ShapePoint[]): number[] {
  const n = points.length;
  return points.flatMap((p, i) => {
    if (p.type !== "corner" || p.radius <= 0) return [];
    const [prev, next] = [points[(i + n - 1) % n]!, points[(i + 1) % n]!];
    const side = Math.min(distance(p, prev), distance(p, next));
    return cornerCut(p, prev, next) > side / 2 + 1e-9 ? [i] : [];
  });
}

/** Problems of each contour on its own: no area, crossing itself, corners rounded too far. */
function contourIssues(shape: CustomShape, box: Template): ShapeIssue[] {
  return shape.contours.flatMap((contour, c): ShapeIssue[] => {
    const single: CustomShape = { kind: "custom", mirror: shape.mirror, contours: [contour] };
    const polygons = pathPolygons(customShapePath(single, box));
    // A bow tie's halves cancel out in area, so crossing is checked first.
    const crossing = polygons.some(crossesItself);
    const area = Math.abs(polygons.reduce((sum, p) => sum + signedArea(p), 0));
    if (!crossing && area < MIN_AREA_MM2) return [{ kind: "noArea", contour: c }];
    const issues: ShapeIssue[] = crossing ? [{ kind: "selfCrossing", contour: c }] : [];
    const points = expandContour(contour, shape.mirror, box);
    const own = contour.points.length;
    for (const i of oversizedCorners(points))
      if (i < own) issues.push({ kind: "radiusTooLarge", contour: c, point: i });
    return issues;
  });
}

/** X of the outline's area centre, to tell a left-right symmetric outline from one that isn't. */
function centreX(d: string): number {
  let area = 0;
  let moment = 0;
  for (const polygon of pathPolygons(d))
    polygon.forEach((p, i) => {
      const q = polygon[(i + 1) % polygon.length]!;
      const a = p.x * q.y - q.x * p.y;
      area += a;
      moment += (p.x + q.x) * a;
    });
  return area === 0 ? 0 : moment / (3 * area);
}

/**
 * Everything wrong with a template's custom outline. Presets are always fine.
 * A back printed on a template whose outline is not left-right symmetric
 * would not line up with the face after the sheet is turned over.
 */
export function shapeIssues(template: Template): ShapeIssue[] {
  const shape = template.shape;
  if (shape.kind !== "custom") return [];
  const issues = contourIssues(shape, template);
  if (template.safe > 0 && outlinePath(template, -template.safe) === "")
    issues.push({ kind: "safeAreaEmpty" });
  const hasBack = !!template.back || !!template.sharedBack;
  const symmetric = shape.mirror.includes("x");
  const offCentre = Math.abs(centreX(outlinePath(template)) - template.width / 2);
  if (hasBack && !symmetric && offCentre > SYMMETRY_TOLERANCE_MM)
    issues.push({ kind: "asymmetricBack" });
  return issues;
}
