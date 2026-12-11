import type { OutlineSpec } from "../outline";
import { parsePath } from "../path/parse";
import { pathPolygons } from "../path/offset";
import type { Point, Subpath } from "../path/types";
import type { Contour, CustomShape, ShapePoint } from "../model/shape";
import { customShapePath } from "./customPath";

/** Handle length of a quarter circle drawn as one cubic, as a share of the radius. */
const KAPPA = 0.5522847498;
const COLLINEAR = 1e-6;

const corner = (x: number, y: number, radius = 0): ShapePoint => ({ x, y, type: "corner", radius });

function polygonShape(points: readonly (readonly [number, number])[], radius = 0): CustomShape {
  return {
    kind: "custom",
    mirror: "none",
    contours: [{ points: points.map(([x, y]) => corner(x, y, radius)) }],
  };
}

function ellipseShape(w: number, h: number): CustomShape {
  const [rx, ry] = [w / 2, h / 2];
  const [kx, ky] = [rx * KAPPA, ry * KAPPA];
  const smooth = (x: number, y: number, inn: Point, out: Point): ShapePoint => ({
    x,
    y,
    in: inn,
    out,
    type: "symmetric",
    radius: 0,
  });
  return {
    kind: "custom",
    mirror: "none",
    contours: [
      {
        points: [
          smooth(rx, 0, { x: rx - kx, y: 0 }, { x: rx + kx, y: 0 }),
          smooth(w, ry, { x: w, y: ry - ky }, { x: w, y: ry + ky }),
          smooth(rx, h, { x: rx + kx, y: h }, { x: rx - kx, y: h }),
          smooth(0, ry, { x: 0, y: ry + ky }, { x: 0, y: ry - ky }),
        ],
      },
    ],
  };
}

/** Editable points of any outline: presets become their corners or curves, a custom shape stays. */
export function toCustomShape(spec: OutlineSpec): CustomShape {
  const { width: w, height: h, shape = { kind: "rect" } } = spec;
  switch (shape.kind) {
    case "custom":
      return shape;
    case "rect": {
      const radius = Math.min(spec.radius, w / 2, h / 2);
      return polygonShape(
        [
          [0, 0],
          [w, 0],
          [w, h],
          [0, h],
        ],
        radius,
      );
    }
    case "ellipse":
      return ellipseShape(w, h);
    case "hex":
      return polygonShape(
        shape.orientation === "flat"
          ? [
              [0, h / 2],
              [w / 4, 0],
              [(3 * w) / 4, 0],
              [w, h / 2],
              [(3 * w) / 4, h],
              [w / 4, h],
            ]
          : [
              [w / 2, 0],
              [w, h / 4],
              [w, (3 * h) / 4],
              [w / 2, h],
              [0, (3 * h) / 4],
              [0, h / 4],
            ],
      );
  }
}

const same = (a: Point, b: Point) =>
  Math.abs(a.x - b.x) < COLLINEAR && Math.abs(a.y - b.y) < COLLINEAR;

/** Smooth when both handles exist and lie on one line through the point. */
function pointType(p: ShapePoint): ShapePoint["type"] {
  if (!p.in || !p.out) return "corner";
  const a = { x: p.in.x - p.x, y: p.in.y - p.y };
  const b = { x: p.out.x - p.x, y: p.out.y - p.y };
  const cross = a.x * b.y - a.y * b.x;
  const dot = a.x * b.x + a.y * b.y;
  return Math.abs(cross) < COLLINEAR * Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y) + COLLINEAR &&
    dot < 0
    ? "smooth"
    : "corner";
}

function subpathToContour(subpath: Subpath): Contour {
  const points: ShapePoint[] = [corner(subpath.start.x, subpath.start.y)];
  for (const segment of subpath.segments) {
    const last = points.at(-1)!;
    if (segment.kind === "cubic") {
      if (!same(segment.c1, last)) last.out = segment.c1;
      const next = corner(segment.to.x, segment.to.y);
      if (!same(segment.c2, segment.to)) next.in = segment.c2;
      points.push(next);
    } else {
      points.push(corner(segment.to.x, segment.to.y));
    }
  }
  // A path that returns to its start closes there: the two ends are one point.
  if (points.length > 2 && same(points[0]!, points.at(-1)!)) {
    const end = points.pop()!;
    if (end.in) points[0]!.in = end.in;
  }
  return { points: points.map((p) => ({ ...p, type: pointType(p) })) };
}

/** Editable contours of SVG path data (every subpath taken as closed). */
export function pathToCustomShape(d: string): CustomShape | undefined {
  const contours = parsePath(d)
    .map(subpathToContour)
    .filter((c) => c.points.length > 2 || c.points.some((p) => p.in ?? p.out));
  return contours.length > 0 ? { kind: "custom", mirror: "none", contours } : undefined;
}

/** Bounds of a custom shape as drawn in a box (mirror copies and rounding included). */
export function customShapeBounds(
  shape: CustomShape,
  box: { width: number; height: number },
): { x: number; y: number; width: number; height: number } {
  const points = pathPolygons(customShapePath(shape, box)).flat();
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** Every point and handle moved by `map`; radii scale with the mean factor. */
export function transformShape(
  shape: CustomShape,
  map: (p: Point) => Point,
  radiusScale = 1,
): CustomShape {
  const move = (p: ShapePoint): ShapePoint => {
    const out: ShapePoint = { ...p, ...map(p), radius: p.radius * radiusScale };
    if (p.in) out.in = map(p.in);
    if (p.out) out.out = map(p.out);
    return out;
  };
  return { ...shape, contours: shape.contours.map((c) => ({ points: c.points.map(move) })) };
}

/** Sets a template's trim size; a custom outline is stretched with it, so the box stays its bounds. */
export function resizeTemplate(
  template: { width: number; height: number; shape: OutlineSpec["shape"] },
  width: number,
  height: number,
): void {
  if (template.shape?.kind === "custom") {
    template.shape = resizeShape(template.shape, template, { width, height });
  }
  template.width = width;
  template.height = height;
}

/** The shape stretched from one trim size to another (Width/Height in Properties). */
export function resizeShape(
  shape: CustomShape,
  from: { width: number; height: number },
  to: { width: number; height: number },
): CustomShape {
  const sx = to.width / from.width;
  const sy = to.height / from.height;
  return transformShape(shape, (p) => ({ x: p.x * sx, y: p.y * sy }), Math.sqrt(sx * sy));
}
