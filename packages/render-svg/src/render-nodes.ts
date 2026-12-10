import { nodeSize, type Node } from "@ttb/core";
import { h, num, type SvgEl } from "./el";
import { renderText } from "./render-text";
import { gearPath, hexCenter, hexPath } from "./shapes";
import { boundString, paintAttrs, paintColor, type RenderState } from "./state";

type NodeOf<T extends Node["type"]> = Extract<Node, { type: T }>;
type Renderer<T extends Node["type"]> = (node: NodeOf<T>, s: RenderState) => SvgEl | null;

const MAX_REPEAT = 200;

function renderImage(node: NodeOf<"image">, s: RenderState): SvgEl {
  const href = node.asset ? s.ctx.assetHref(node.asset) : undefined;
  if (!href || s.paint !== "normal") {
    return h("rect", {
      width: node.w,
      height: node.h,
      fill: paintColor("#d8d8de", s.paint),
      "data-missing": href ? undefined : "image",
    });
  }
  const aspect = { cover: "xMidYMid slice", contain: "xMidYMid meet", fill: "none" }[node.fit];
  return h("image", { href, width: node.w, height: node.h, preserveAspectRatio: aspect });
}

/**
 * An HTML block. The markup is drawn by the HTML engine in a separate async
 * pass; until it is ready the editor shows a dashed frame.
 */
function renderHtml(node: NodeOf<"html">, s: RenderState): SvgEl | null {
  const drawn = s.paint === "normal" ? s.ctx.htmlBlock?.(node, s.ctx) : undefined;
  if (drawn) return drawn;
  if (s.ctx.target !== "editor") return null;
  return h("rect", {
    width: node.w,
    height: node.h,
    fill: "none",
    stroke: paintColor("#8a8a96", s.paint),
    "stroke-width": 0.3,
    "stroke-dasharray": "1.5 1",
    "data-pending": "html",
  });
}

function cellCenter(node: NodeOf<"grid">, col: number, row: number) {
  if (node.kind === "hex") return hexCenter(col, row, node.cell);
  return { x: col * node.cell + node.cell / 2, y: row * node.cell + node.cell / 2 };
}

function cellShape(node: NodeOf<"grid">, col: number, row: number): SvgEl {
  if (node.kind === "hex") {
    const c = cellCenter(node, col, row);
    return h("path", { d: hexPath(c.x, c.y, node.cell) });
  }
  return h("rect", { x: col * node.cell, y: row * node.cell, width: node.cell, height: node.cell });
}

function cellLabel(node: NodeOf<"grid">, col: number, row: number): SvgEl {
  const c = cellCenter(node, col, row);
  const label = `${String(col + 1).padStart(2, "0")}${String(row + 1).padStart(2, "0")}`;
  return h(
    "text",
    { x: c.x, y: c.y + node.cell * 0.08, "text-anchor": "middle", "font-size": node.cell * 0.22 },
    label,
  );
}

function renderGrid(node: NodeOf<"grid">, s: RenderState): SvgEl {
  const attrs = paintAttrs({ stroke: "#1b1b1f", strokeWidth: 0.25, ...node.style }, s.paint);
  const cells: SvgEl[] = [];
  const labels: SvgEl[] = [];
  for (let row = 0; row < node.rows; row++) {
    for (let col = 0; col < node.cols; col++) {
      cells.push(cellShape(node, col, row));
      if (node.numbering) labels.push(cellLabel(node, col, row));
    }
  }
  const labelGroup = labels.length
    ? h("g", { fill: attrs.stroke ?? "#1b1b1f", "font-family": "Noto Sans" }, ...labels)
    : null;
  return h("g", {}, h("g", attrs, ...cells), labelGroup);
}

/** Number of copies: a bound count from data wins over the fixed one. */
export function repeatCount(node: NodeOf<"repeat">, s: RenderState): number {
  const bound = boundString(node, "count", s.ctx);
  const parsed = bound !== undefined ? Number.parseInt(bound, 10) : Number.NaN;
  return Math.max(0, Math.min(MAX_REPEAT, Number.isFinite(parsed) ? parsed : node.count));
}

/** Offset of copy `i` of `count` for the repeater layout. */
export function repeatOffset(node: NodeOf<"repeat">, i: number, count: number) {
  const size = nodeSize(node.child);
  if (node.layout === "row") return { x: i * (size.w + node.spacing), y: 0 };
  if (node.layout === "column") return { x: 0, y: i * (size.h + node.spacing) };
  // Arc: spread over 120° around a centre below the first item.
  const radius = Math.max(size.w, size.h) * 2 + node.spacing * 4;
  const a = ((count > 1 ? i / (count - 1) : 0.5) - 0.5) * ((Math.PI * 2) / 3);
  return { x: radius * Math.sin(a), y: radius * (1 - Math.cos(a)) };
}

function renderRepeat(node: NodeOf<"repeat">, s: RenderState): SvgEl {
  const count = repeatCount(node, s);
  const items: SvgEl[] = [];
  for (let i = 0; i < count; i++) {
    const child = s.renderNode(node.child, s, `${node.id}_${i}`);
    const o = repeatOffset(node, i, count);
    if (child) items.push(h("g", { transform: `translate(${num(o.x)} ${num(o.y)})` }, child));
  }
  return h("g", {}, ...items);
}

function renderDieline(node: NodeOf<"dieline">): SvgEl {
  return h("path", {
    d: node.d,
    fill: "none",
    stroke: node.kind === "cut" ? "#d0302f" : "#2f6fd0",
    "stroke-width": 0.2,
    "stroke-dasharray": node.kind === "fold" ? "1.5 1" : undefined,
  });
}

/** One renderer per node type (groups are handled by the caller for masks). */
export const NODE_RENDERERS: { [T in Exclude<Node["type"], "group">]: Renderer<T> } = {
  rect: (n, s) =>
    h("rect", { width: n.w, height: n.h, rx: n.style.radius, ...paintAttrs(n.style, s.paint) }),
  ellipse: (n, s) =>
    h("ellipse", {
      cx: n.w / 2,
      cy: n.h / 2,
      rx: n.w / 2,
      ry: n.h / 2,
      ...paintAttrs(n.style, s.paint),
    }),
  path: (n, s) => h("path", { d: n.d, ...paintAttrs(n.style, s.paint) }),
  text: renderText,
  image: renderImage,
  html: renderHtml,
  gear: (n, s) =>
    h("path", { d: gearPath(n.teeth, n.outerR, n.innerR), ...paintAttrs(n.style, s.paint) }),
  grid: renderGrid,
  repeat: renderRepeat,
  dieline: renderDieline,
};
