import { nodePivot, type Node, type Style } from "@ttb/core";
import { resolveTemplate, type RenderContext } from "./context";
import { num, type Attr, type SvgEl } from "./el";
import type { MechanicsView } from "./mechanics";
import type { PlyView } from "./plies";

/** Collects <defs> (masks, filters, paths) while rendering. */
export class Defs {
  readonly items: SvgEl[] = [];
  add(el: SvgEl): void {
    this.items.push(el);
  }
}

/** "white"/"black" paint flat colours for mask content. */
export type Paint = "normal" | "white" | "black";

export interface RenderState {
  ctx: RenderContext;
  defs: Defs;
  paint: Paint;
  /** Hidden nodes and joint poses of the face's moving parts. */
  mech?: MechanicsView | undefined;
  /** Hidden, faded and clipped physical layers of the face. */
  plies?: PlyView | undefined;
  /** Piece roots (layer groups, part nodes, an unlayered face) that have holes to cut. */
  holes?: ReadonlySet<string> | undefined;
  /** Set while drawing only a piece's holes: into its mask, or as editor guides. */
  holePass?: { kind: "mask" | "guide"; piece: string } | undefined;
  /** Recursion entry point, passed in to keep node renderers free of import cycles. */
  renderNode(node: Node, s: RenderState, idSuffix?: string): SvgEl | null;
}

/** Whether a node is part of the current output. */
export function isIncluded(node: Node, ctx: RenderContext): boolean {
  if (!node.visible) return false;
  if (ctx.target === "editor") return true;
  if (node.export.guide) return false;
  if (ctx.target === "print" && !node.export.print) return false;
  if (ctx.target === "digital" && !node.export.digital) return false;
  return !(ctx.variant === "lowInk" && !node.export.lowInk);
}

/** SVG transform: translate, then rotate/scale around the node's centre. */
export function transformAttr(node: Node): string | undefined {
  const t = node.transform;
  const parts: string[] = [];
  if (t.x || t.y) parts.push(`translate(${num(t.x)} ${num(t.y)})`);
  const scaled = t.scaleX !== 1 || t.scaleY !== 1;
  if (t.rotate || scaled) {
    const p = nodePivot(node);
    parts.push(`translate(${num(p.x)} ${num(p.y)})`);
    if (t.rotate) parts.push(`rotate(${num(t.rotate)})`);
    if (scaled) parts.push(`scale(${num(t.scaleX)} ${num(t.scaleY)})`);
    parts.push(`translate(${num(-p.x)} ${num(-p.y)})`);
  }
  return parts.length ? parts.join(" ") : undefined;
}

/** The colour to draw with: the given one, or flat white/black inside masks. */
export function paintColor(color: string, paint: Paint): string {
  if (paint === "normal") return color;
  return paint === "white" ? "#fff" : "#000";
}

export function paintAttrs(style: Style, paint: Paint): Record<string, Attr> {
  if (paint !== "normal") {
    const c = paintColor("", paint);
    return {
      fill: style.fill ? c : "none",
      stroke: style.stroke ? c : undefined,
      "stroke-width": style.strokeWidth,
    };
  }
  return {
    fill: style.fill ?? "none",
    stroke: style.stroke,
    "stroke-width": style.stroke ? (style.strokeWidth ?? 0.25) : undefined,
    opacity: style.opacity,
  };
}

/** Value of a bound property for the current card, if any. */
export function boundString(node: Node, prop: string, ctx: RenderContext): string | undefined {
  const b = node.bind[prop];
  if (!b) return undefined;
  if (ctx.evaluate) return ctx.evaluate(b);
  return b.kind === "template" ? resolveTemplate(b.template, ctx) : undefined;
}
