import { nodeBounds, nodeSize, type Node } from "@ttb/core";
import { resolveTemplate, type RenderContext } from "./context";
import { h, num, type SvgEl } from "./el";
import { boundString, type RenderState } from "./state";

type RepeatNode = Extract<Node, { type: "repeat" }>;

const MAX_REPEAT = 200;
const FULL_TURN = 360;

/** Values of the copies, from the bound or designed comma list. */
export function repeatItems(node: RepeatNode, ctx: RenderContext): string[] {
  const list = boundString(node, "items", ctx) ?? node.items ?? "";
  return list.trim() ? list.split(/[,\n]/).map((v) => v.trim()) : [];
}

/** Copies to draw: the bound count, else one per item, else the designed count. */
export function repeatCount(node: RepeatNode, ctx: RenderContext): number {
  const bound = boundString(node, "count", ctx);
  const parsed = bound !== undefined ? Number.parseInt(bound, 10) : Number.NaN;
  const items = repeatItems(node, ctx).length;
  const count = Number.isFinite(parsed) ? parsed : items || node.count;
  return Math.max(0, Math.min(MAX_REPEAT, count));
}

/** Ring radius: as designed, else twice the copy size. */
export function ringRadius(node: RepeatNode): number {
  const size = nodeSize(node.child);
  return node.radius ?? Math.max(size.w, size.h) * 2;
}

/** Where copy `i` goes: a shift, plus a turn around the copy's centre on a ring. */
export function repeatOffset(node: RepeatNode, i: number, count: number) {
  const size = nodeSize(node.child);
  if (node.layout === "row") return { x: i * (size.w + node.spacing), y: 0, turn: 0 };
  if (node.layout === "column") return { x: 0, y: i * (size.h + node.spacing), turn: 0 };
  if (node.layout === "ring") {
    const b = nodeBounds(node.child);
    const r = ringRadius(node);
    const turn = count > 0 ? (i * FULL_TURN) / count : 0;
    const a = (turn * Math.PI) / 180;
    const centre = { x: r + b.w / 2, y: r + b.h / 2 };
    const at = { x: centre.x + r * Math.sin(a), y: centre.y - r * Math.cos(a) };
    return { x: at.x - (b.x + b.w / 2), y: at.y - (b.y + b.h / 2), turn };
  }
  // Arc: spread over 120° around a centre below the first item.
  const radius = Math.max(size.w, size.h) * 2 + node.spacing * 4;
  const a = ((count > 1 ? i / (count - 1) : 0.5) - 0.5) * ((Math.PI * 2) / 3);
  return { x: radius * Math.sin(a), y: radius * (1 - Math.cos(a)), turn: 0 };
}

/** Context of one copy: {{$i}} (from 0) and {{$item}} resolve to the copy's own values. */
function copyContext(ctx: RenderContext, i: number, item: string | undefined): RenderContext {
  const resolveField = (name: string) =>
    name === "$i" ? String(i) : name === "$item" ? (item ?? "") : ctx.resolveField(name);
  const copy: RenderContext = { ...ctx, resolveField };
  const evaluate = ctx.evaluate;
  if (evaluate) {
    copy.evaluate = (b) =>
      b.kind === "template" ? resolveTemplate(b.template, copy) : evaluate(b);
  }
  return copy;
}

export function renderRepeat(node: RepeatNode, s: RenderState): SvgEl {
  const count = repeatCount(node, s.ctx);
  const items = repeatItems(node, s.ctx);
  const b = nodeBounds(node.child);
  const pivot = `${num(b.x + b.w / 2)} ${num(b.y + b.h / 2)}`;
  const copies: SvgEl[] = [];
  for (let i = 0; i < count; i++) {
    const child = s.renderNode(
      node.child,
      { ...s, ctx: copyContext(s.ctx, i, items[i]) },
      `${node.id}_${i}`,
    );
    const o = repeatOffset(node, i, count);
    const turn = o.turn ? ` rotate(${num(o.turn)} ${pivot})` : "";
    if (child)
      copies.push(h("g", { transform: `translate(${num(o.x)} ${num(o.y)})${turn}` }, child));
  }
  return h("g", {}, ...copies);
}
