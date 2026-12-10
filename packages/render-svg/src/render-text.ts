import { BUILTIN_ICON_MAP, type TextNode, type TextStyle } from "@ttb/core";
import type { RenderContext } from "./context";
import { h, num, type SvgEl } from "./el";
import { boundString, paintColor, type RenderState } from "./state";
import { fontOf, layoutText, type LaidItem, type TextLayout } from "./text";

type TextItem = Extract<LaidItem, { kind: "text" }>;
type IconItem = Extract<LaidItem, { kind: "icon" }>;

const BOUND_FIELD = "__bound";

/**
 * A bound text template (e.g. "{{rules}}") replaces the node content. Its
 * value may hold markup like ":fire:", so it is routed through a field.
 */
export function withBoundText(
  node: TextNode,
  ctx: RenderContext,
): { node: TextNode; ctx: RenderContext } {
  const bound = boundString(node, "text", ctx);
  if (bound === undefined) return { node, ctx };
  return {
    node: { ...node, content: [{ t: "field", name: BOUND_FIELD }] },
    ctx: { ...ctx, resolveField: (k) => (k === BOUND_FIELD ? bound : ctx.resolveField(k)) },
  };
}

function textSpan(item: TextItem, ts: TextStyle, s: RenderState): SvgEl {
  return h(
    "tspan",
    {
      x: item.x,
      y: item.y,
      "font-weight": item.style.bold ? Math.max(700, ts.weight) : undefined,
      "font-style": item.style.italic ? "italic" : undefined,
      "text-decoration": item.style.underline ? "underline" : undefined,
      fill: item.style.color && s.paint === "normal" ? item.style.color : undefined,
    },
    item.text,
  );
}

/** A text item as curves, or undefined when the outliner has no font for it. */
function outlinedItem(item: TextItem, node: TextNode, size: number, fill: string, s: RenderState) {
  const d = s.ctx.outline?.(
    item.text,
    fontOf(node, size, item.style),
    node.textStyle.letterSpacing,
  );
  if (d === undefined) return undefined;
  const color = item.style.color && s.paint === "normal" ? item.style.color : fill;
  const underline =
    item.style.underline &&
    h("rect", { x: 0, y: size * 0.1, width: item.w, height: size * 0.06, fill: color });
  return h(
    "g",
    { transform: `translate(${num(item.x)} ${num(item.y)})`, fill: color },
    h("path", { d }),
    underline,
  );
}

/** Built-in icons are 24-unit paths scaled to the icon width. */
const BUILTIN_ICON_UNITS = 24;

/** An inline icon: project image, built-in vector, or an outlined placeholder when unknown. */
export function iconElement(item: IconItem, top: number, fill: string, ctx: RenderContext): SvgEl {
  const asset = ctx.icons.get(item.code);
  const href = asset ? ctx.assetHref(asset) : undefined;
  if (href) {
    return h("image", {
      href,
      x: item.x,
      y: top,
      width: item.w,
      height: item.w,
      "data-icon": item.code,
    });
  }
  const builtin = BUILTIN_ICON_MAP.get(item.code);
  if (builtin) {
    return h("path", {
      d: builtin.d,
      fill,
      transform: `translate(${num(item.x)} ${num(top)}) scale(${num(item.w / BUILTIN_ICON_UNITS)})`,
      "data-icon": item.code,
    });
  }
  const w = item.w;
  return h("rect", {
    x: item.x + w * 0.1,
    y: top + w * 0.1,
    width: w * 0.8,
    height: w * 0.8,
    rx: w * 0.2,
    fill: "none",
    stroke: fill,
    "stroke-width": w * 0.08,
    "data-icon": item.code,
  });
}

function textElement(spans: SvgEl[], ts: TextStyle, size: number, fill: string): SvgEl {
  return h(
    "text",
    {
      "font-family": ts.font,
      "font-size": size,
      "font-weight": ts.weight !== 400 ? ts.weight : undefined,
      "letter-spacing": ts.letterSpacing || undefined,
      fill,
      "xml:space": "preserve",
    },
    ...spans,
  );
}

/** Invisible hit box so empty or short text stays clickable; flags overflow in the editor. */
function hitBox(node: TextNode, layout: TextLayout): SvgEl {
  return h("rect", {
    width: node.box.w,
    height: node.box.h,
    fill: "transparent",
    "data-overflow": layout.overflow ? "true" : undefined,
  });
}

export function renderText(source: TextNode, s: RenderState): SvgEl {
  const { node, ctx } = withBoundText(source, s.ctx);
  const layout = layoutText(node, ctx);
  const ts = source.textStyle;
  const fill = paintColor(ts.fill, s.paint);
  const items = layout.lines.flat();
  const texts = items.filter((i): i is TextItem => i.kind === "text");
  const outlined = texts.map((i) => outlinedItem(i, node, layout.size, fill, s));
  const spans = texts.filter((_, k) => !outlined[k]).map((i) => textSpan(i, ts, s));
  const icons = items
    .filter((i): i is IconItem => i.kind === "icon")
    .map((i) => iconElement(i, i.y - layout.size * 0.8, fill, ctx));
  const children: SvgEl[] = [];
  if (ctx.target === "editor") children.push(hitBox(source, layout));
  children.push(...outlined.filter((el): el is SvgEl => !!el));
  if (spans.length) children.push(textElement(spans, ts, layout.size, fill));
  children.push(...icons);
  return h("g", {}, ...children);
}
