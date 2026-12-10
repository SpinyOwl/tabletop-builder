import { nodePivot, type Node } from "@ttb/core";

/** 2D affine transform in SVG order: x' = a·x + c·y + e, y' = b·x + d·y + f. */
export type Matrix = readonly [number, number, number, number, number, number];

export const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** `m` then `n`: the transform of a child `n` inside a parent `m`. */
export function multiply(m: Matrix, n: Matrix): Matrix {
  const [a, b, c, d, e, f] = m;
  const [a2, b2, c2, d2, e2, f2] = n;
  return [
    a * a2 + c * b2,
    b * a2 + d * b2,
    a * c2 + c * d2,
    b * c2 + d * d2,
    a * e2 + c * f2 + e,
    b * e2 + d * f2 + f,
  ];
}

export const translate = (x: number, y: number): Matrix => [1, 0, 0, 1, x, y];

function rotation(degrees: number): Matrix {
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [cos, sin, -sin, cos, 0, 0];
}

/** A node's own transform, as render-svg draws it: move, then turn/scale about its centre. */
export function nodeMatrix(node: Node): Matrix {
  const t = node.transform;
  const moved = translate(t.x, t.y);
  if (!t.rotate && t.scaleX === 1 && t.scaleY === 1) return moved;
  const p = nodePivot(node);
  return [
    translate(p.x, p.y),
    rotation(t.rotate),
    [t.scaleX, 0, 0, t.scaleY, 0, 0] as Matrix,
    translate(-p.x, -p.y),
  ].reduce(multiply, moved);
}

/** Where a point lands under a matrix. */
export function apply(m: Matrix, x: number, y: number): { x: number; y: number } {
  const [a, b, c, d, e, f] = m;
  return { x: a * x + c * y + e, y: b * x + d * y + f };
}
