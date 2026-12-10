import type { Node } from "./model/node";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Intrinsic size of a node in its own coordinates (before transform). */
export function nodeSize(node: Node): { w: number; h: number } {
  switch (node.type) {
    case "rect":
    case "ellipse":
    case "image":
    case "html":
      return { w: node.w, h: node.h };
    case "text":
      return { w: node.box.w, h: node.box.h };
    case "gear":
      return { w: node.outerR * 2, h: node.outerR * 2 };
    case "grid":
      return gridSize(node.kind, node.cols, node.rows, node.cell);
    case "repeat":
      return repeatSize(node);
    case "group": {
      const b = unionBounds(node.children.filter((c) => c.visible).map(nodeBounds));
      return { w: b.x + b.w, h: b.y + b.h };
    }
    case "path":
    case "dieline":
      return pathSize(node.d);
  }
}

/** Size of a repeater from its child's bounds and layout. */
function repeatSize(node: Extract<Node, { type: "repeat" }>): { w: number; h: number } {
  const c = nodeBounds(node.child);
  const n = Math.max(1, node.count);
  if (node.layout === "column") return { w: c.x + c.w, h: c.y + n * c.h + (n - 1) * node.spacing };
  if (node.layout === "arc") return { w: c.x + c.w, h: c.y + c.h };
  if (node.layout === "ring") {
    const r = node.radius ?? Math.max(c.w, c.h) * 2;
    return { w: 2 * r + c.w, h: 2 * r + c.h };
  }
  return { w: c.x + n * c.w + (n - 1) * node.spacing, h: c.y + c.h };
}

/** Width and height of a square or pointy-top hex grid; `cell` is the cell width. */
export function gridSize(kind: "square" | "hex", cols: number, rows: number, cell: number) {
  if (kind === "square") return { w: cols * cell, h: rows * cell };
  const r = cell / Math.sqrt(3);
  return { w: cols * cell + (rows > 1 ? cell / 2 : 0), h: r * 2 + (rows - 1) * r * 1.5 };
}

/** Rough bounds of path data: max of absolute coordinates (good enough for selection). */
function pathSize(d: string): { w: number; h: number } {
  const nums = d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi)?.map(Number) ?? [];
  let w = 0;
  let h = 0;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    w = Math.max(w, nums[i]!);
    h = Math.max(h, nums[i + 1]!);
  }
  return { w, h };
}

/** Rotation/scale pivot: centre of the node's own box. */
export function nodePivot(node: Node): { x: number; y: number } {
  const { w, h } = nodeSize(node);
  return { x: w / 2, y: h / 2 };
}

/** Axis-aligned bounds of a node in its parent's coordinates. */
export function nodeBounds(node: Node): Rect {
  const { w, h } = nodeSize(node);
  const t = node.transform;
  const cx = w / 2;
  const cy = h / 2;
  const rad = (t.rotate * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const pts = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ].map(([px, py]) => {
    const dx = (px! - cx) * t.scaleX;
    const dy = (py! - cy) * t.scaleY;
    return [t.x + cx + dx * cos - dy * sin, t.y + cy + dx * sin + dy * cos] as const;
  });
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export function unionBounds(rects: Rect[]): Rect {
  if (!rects.length) return { x: 0, y: 0, w: 0, h: 0 };
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  const x2 = Math.max(...rects.map((r) => r.x + r.w));
  const y2 = Math.max(...rects.map((r) => r.y + r.h));
  return { x, y, w: x2 - x, h: y2 - y };
}

export function snap(v: number, step: number): number {
  return step > 0 ? Math.round(v / step) * step : v;
}
