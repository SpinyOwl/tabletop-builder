import type { Contour, ShapePoint } from "../model/shape";
import type { Point } from "../path/types";

/** A box drawn on the canvas, in template millimetres. */
export interface DrawBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type PrimitiveKind = "rect" | "ellipse" | "polygon";

/** Handle length of a quarter circle drawn with one cubic. */
const KAPPA = 0.5522847498;
export const MIN_POLYGON_SIDES = 3;
export const MAX_POLYGON_SIDES = 24;

const corner = (x: number, y: number): ShapePoint => ({ x, y, type: "corner", radius: 0 });

/** The box between two dragged corners; Shift-like `square` keeps the sides equal. */
export function boxBetween(a: Point, b: Point, square = false): DrawBox {
  let width = Math.abs(b.x - a.x);
  let height = Math.abs(b.y - a.y);
  if (square) width = height = Math.max(width, height);
  return {
    x: b.x < a.x ? a.x - width : a.x,
    y: b.y < a.y ? a.y - height : a.y,
    width,
    height,
  };
}

function rectContour(b: DrawBox): Contour {
  const right = b.x + b.width;
  const bottom = b.y + b.height;
  return {
    points: [corner(b.x, b.y), corner(right, b.y), corner(right, bottom), corner(b.x, bottom)],
  };
}

function ellipseContour(b: DrawBox): Contour {
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  const hx = (b.width / 2) * KAPPA;
  const hy = (b.height / 2) * KAPPA;
  const point = (x: number, y: number, dx: number, dy: number): ShapePoint => ({
    x,
    y,
    type: "symmetric",
    radius: 0,
    in: { x: x - dx, y: y - dy },
    out: { x: x + dx, y: y + dy },
  });
  return {
    points: [
      point(cx, b.y, hx, 0),
      point(b.x + b.width, cy, 0, hy),
      point(cx, b.y + b.height, -hx, 0),
      point(b.x, cy, 0, -hy),
    ],
  };
}

/** A regular polygon inscribed in the box's ellipse, first vertex at the top. */
function polygonContour(b: DrawBox, sides: number): Contour {
  const n = Math.round(Math.min(MAX_POLYGON_SIDES, Math.max(MIN_POLYGON_SIDES, sides)));
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  return {
    points: Array.from({ length: n }, (_, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      return corner(cx + (Math.cos(angle) * b.width) / 2, cy + (Math.sin(angle) * b.height) / 2);
    }),
  };
}

/** A new closed contour of a primitive filling the box. */
export function primitiveContour(kind: PrimitiveKind, box: DrawBox, sides = 6): Contour {
  if (kind === "rect") return rectContour(box);
  if (kind === "ellipse") return ellipseContour(box);
  return polygonContour(box, sides);
}
