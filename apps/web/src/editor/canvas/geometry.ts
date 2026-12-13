import { createNode, localName, parseRichText, snap, type ContentLang, type Node } from "@ttb/core";
import type { Tool } from "../editorStore";

export interface Pt {
  x: number;
  y: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";
export const HANDLES: Handle[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

const MIN_SIZE = 0.5;

type BoxNode = Extract<Node, { type: "rect" | "ellipse" | "image" | "html" | "track" | "hole" }>;

const BOX_TYPES = new Set<Node["type"]>(["rect", "ellipse", "image", "html", "track", "hole"]);
/** Nodes sized by their own w and h. */
export const isBoxNode = (n: Node): n is BoxNode => BOX_TYPES.has(n.type);

/** Local size fields of a resizable node. */
export function sizeOf(n: Node): { w: number; h: number } | undefined {
  if (isBoxNode(n)) return { w: n.w, h: n.h };
  if (n.type === "text") return { w: n.box.w, h: n.box.h };
  return undefined;
}

export function applySize(n: Node, w: number, h: number): void {
  if (isBoxNode(n)) {
    n.w = w;
    n.h = h;
  } else if (n.type === "text") {
    n.box.w = w;
    n.box.h = h;
  }
}

/** Moves one edge pair of a box; `lowSide`/`highSide` say which edge the handle drags. */
function resizeAxis(start: number, size: number, delta: number, low: boolean, high: boolean) {
  if (low) {
    const pos = Math.min(start + delta, start + size - MIN_SIZE);
    return { pos, size: size - (pos - start) };
  }
  if (high) return { pos: start, size: Math.max(MIN_SIZE, size + delta) };
  return { pos: start, size };
}

export function resizeBox(b: Box, handle: Handle, dx: number, dy: number): Box {
  const x = resizeAxis(b.x, b.w, dx, handle.includes("w"), handle.includes("e"));
  const y = resizeAxis(b.y, b.h, dy, handle.includes("n"), handle.includes("s"));
  return { x: x.pos, y: y.pos, w: x.size, h: y.size };
}

/** Screen position of a resize handle on a box. */
export function handlePoint(b: Box, handle: Handle): Pt {
  const along = (pos: number, size: number, low: boolean, high: boolean) =>
    pos + (low ? 0 : high ? size : size / 2);
  return {
    x: along(b.x, b.w, handle.includes("w"), handle.includes("e")),
    y: along(b.y, b.h, handle.includes("n"), handle.includes("s")),
  };
}

export function normBox(a: Pt, b: Pt): Box {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  };
}

export function boxesIntersect(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function snapBox(b: Box, step: number): Box {
  const x = snap(b.x, step);
  const y = snap(b.y, step);
  return {
    x,
    y,
    w: Math.max(step || MIN_SIZE, snap(b.x + b.w, step) - x),
    h: Math.max(step || MIN_SIZE, snap(b.y + b.h, step) - y),
  };
}

const SHAPE_FILL = "#93b2e2";

/** A layer drawn with `tool` over `b`, named in `lang`. */
export function makeNode(tool: Tool, b: Box, lang: ContentLang = "en"): Node | undefined {
  const transform = { x: b.x, y: b.y, rotate: 0, scaleX: 1, scaleY: 1 };
  switch (tool) {
    case "rect":
    case "ellipse":
      return createNode({
        type: tool,
        name: localName(tool === "rect" ? "Rectangle" : "Ellipse", lang),
        transform,
        w: b.w,
        h: b.h,
        style: { fill: SHAPE_FILL },
      });
    case "text":
      return createNode({
        type: "text",
        name: localName("Text", lang),
        transform,
        box: { w: b.w, h: b.h, fit: "shrink" },
        content: parseRichText(localName("Text", lang)),
      });
    default:
      return undefined;
  }
}
