import {
  nodePivot,
  nodeSize,
  type Component,
  type Effect,
  type GroupNode,
  type Node,
  type Style,
  type TextNode,
} from "@ttb/core";
import { resolveTemplate, type RenderContext } from "./context";
import { h, num, type SvgEl } from "./el";
import { gearPath, hexCenter, hexPath } from "./shapes";
import { layoutText } from "./text";

/** Collects <defs> (masks, filters) while rendering. */
class Defs {
  readonly items: SvgEl[] = [];
  add(el: SvgEl) {
    this.items.push(el);
  }
}

type Paint = "normal" | "white" | "black";

interface State {
  ctx: RenderContext;
  defs: Defs;
  paint: Paint;
}

/** Whether a node is part of the current output. */
export function isIncluded(node: Node, ctx: RenderContext): boolean {
  if (!node.visible) return false;
  if (ctx.target === "editor") return true;
  if (node.export.guide) return false;
  if (ctx.target === "print" && !node.export.print) return false;
  if (ctx.target === "digital" && !node.export.digital) return false;
  if (ctx.variant === "lowInk" && !node.export.lowInk) return false;
  return true;
}

function transformAttr(node: Node): string | undefined {
  const t = node.transform;
  const parts: string[] = [];
  if (t.x || t.y) parts.push(`translate(${num(t.x)} ${num(t.y)})`);
  if (t.rotate || t.scaleX !== 1 || t.scaleY !== 1) {
    const p = nodePivot(node);
    parts.push(`translate(${num(p.x)} ${num(p.y)})`);
    if (t.rotate) parts.push(`rotate(${num(t.rotate)})`);
    if (t.scaleX !== 1 || t.scaleY !== 1) parts.push(`scale(${num(t.scaleX)} ${num(t.scaleY)})`);
    parts.push(`translate(${num(-p.x)} ${num(-p.y)})`);
  }
  return parts.length ? parts.join(" ") : undefined;
}

function paintAttrs(style: Style, s: State): Record<string, string | number | undefined> {
  if (s.paint !== "normal") {
    const c = s.paint === "white" ? "#fff" : "#000";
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
function boundString(node: Node, prop: string, ctx: RenderContext): string | undefined {
  const b = node.bind[prop];
  if (!b) return undefined;
  if (b.kind === "template") return resolveTemplate(b.template, ctx);
  return undefined; // lookup / expr / when are evaluated by the data layer (stage 3)
}

function effectFilter(id: string, effects: Effect[]): SvgEl {
  const prims = effects.map((e) => {
    switch (e.type) {
      case "shadow":
        return h("feDropShadow", {
          dx: e.dx,
          dy: e.dy,
          stdDeviation: e.blur / 2,
          "flood-color": e.color,
        });
      case "glow":
        return h("feDropShadow", {
          dx: 0,
          dy: 0,
          stdDeviation: e.blur / 2,
          "flood-color": e.color,
        });
      case "blur":
        return h("feGaussianBlur", { stdDeviation: e.radius / 2 });
    }
  });
  return h(
    "filter",
    {
      id,
      x: "-50%",
      y: "-50%",
      width: "200%",
      height: "200%",
      "color-interpolation-filters": "sRGB",
    },
    ...prims,
  );
}

function renderText(node: TextNode, s: State): SvgEl {
  const { ctx } = s;
  const bound = boundString(node, "text", ctx);
  const n: TextNode =
    bound !== undefined ? { ...node, content: [{ t: "text", text: bound }] } : node;
  // A bound template may still hold markup like ":fire:"; route it through fields.
  const content =
    bound !== undefined ? { ...n, content: [{ t: "field" as const, name: "__bound" }] } : n;
  const layoutCtx: RenderContext =
    bound !== undefined
      ? { ...ctx, resolveField: (k) => (k === "__bound" ? bound : ctx.resolveField(k)) }
      : ctx;
  const layout = layoutText(content, layoutCtx);
  const ts = node.textStyle;
  const fill = s.paint === "normal" ? ts.fill : s.paint === "white" ? "#fff" : "#000";
  const children: SvgEl[] = [];
  const spans: SvgEl[] = [];
  for (const line of layout.lines) {
    for (const item of line) {
      if (item.kind === "text") {
        spans.push(
          h(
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
          ),
        );
      } else {
        const asset = ctx.icons.get(item.code);
        const href = asset ? ctx.assetHref(asset) : undefined;
        const y = item.y - layout.size * 0.8;
        children.push(
          href
            ? h("image", {
                href,
                x: item.x,
                y,
                width: item.w,
                height: item.w,
                "data-icon": item.code,
              })
            : h("rect", {
                x: item.x + item.w * 0.1,
                y: y + item.w * 0.1,
                width: item.w * 0.8,
                height: item.w * 0.8,
                rx: item.w * 0.2,
                fill: "none",
                stroke: fill,
                "stroke-width": item.w * 0.08,
                "data-icon": item.code,
              }),
        );
      }
    }
  }
  if (spans.length) {
    children.unshift(
      h(
        "text",
        {
          "font-family": ts.font,
          "font-size": layout.size,
          "font-weight": ts.weight !== 400 ? ts.weight : undefined,
          "letter-spacing": ts.letterSpacing || undefined,
          fill,
          "xml:space": "preserve",
        },
        ...spans,
      ),
    );
  }
  if (ctx.target === "editor") {
    // Invisible box so empty or short text stays clickable; flags overflow.
    children.unshift(
      h("rect", {
        width: node.box.w,
        height: node.box.h,
        fill: "transparent",
        "data-overflow": layout.overflow ? "true" : undefined,
      }),
    );
  }
  return h("g", {}, ...children);
}

function renderShape(node: Node, s: State): SvgEl | null {
  const { ctx } = s;
  switch (node.type) {
    case "group":
      return renderChildren(node, s);
    case "rect":
      return h("rect", {
        width: node.w,
        height: node.h,
        rx: node.style.radius,
        ...paintAttrs(node.style, s),
      });
    case "ellipse":
      return h("ellipse", {
        cx: node.w / 2,
        cy: node.h / 2,
        rx: node.w / 2,
        ry: node.h / 2,
        ...paintAttrs(node.style, s),
      });
    case "path":
      return h("path", { d: node.d, ...paintAttrs(node.style, s) });
    case "text":
      return renderText(node, s);
    case "image": {
      const href = node.asset ? ctx.assetHref(node.asset) : undefined;
      if (!href || s.paint !== "normal") {
        return h("rect", {
          width: node.w,
          height: node.h,
          fill: s.paint === "normal" ? "#d8d8de" : s.paint === "white" ? "#fff" : "#000",
          "data-missing": href ? undefined : "image",
        });
      }
      const par =
        node.fit === "cover" ? "xMidYMid slice" : node.fit === "contain" ? "xMidYMid meet" : "none";
      return h("image", { href, width: node.w, height: node.h, preserveAspectRatio: par });
    }
    case "gear":
      return h("path", {
        d: gearPath(node.teeth, node.outerR, node.innerR),
        ...paintAttrs(node.style, s),
      });
    case "grid":
      return renderGrid(node, s);
    case "repeat":
      return renderRepeat(node, s);
    case "dieline":
      return h("path", {
        d: node.d,
        fill: "none",
        stroke: node.kind === "cut" ? "#d0302f" : "#2f6fd0",
        "stroke-width": 0.2,
        "stroke-dasharray": node.kind === "fold" ? "1.5 1" : undefined,
      });
  }
}

function renderGrid(node: Extract<Node, { type: "grid" }>, s: State): SvgEl {
  const attrs = paintAttrs({ stroke: "#1b1b1f", strokeWidth: 0.25, ...node.style }, s);
  const cells: SvgEl[] = [];
  const labels: SvgEl[] = [];
  for (let r = 0; r < node.rows; r++) {
    for (let c = 0; c < node.cols; c++) {
      const center =
        node.kind === "hex"
          ? hexCenter(c, r, node.cell)
          : { x: c * node.cell + node.cell / 2, y: r * node.cell + node.cell / 2 };
      cells.push(
        node.kind === "hex"
          ? h("path", { d: hexPath(center.x, center.y, node.cell) })
          : h("rect", { x: c * node.cell, y: r * node.cell, width: node.cell, height: node.cell }),
      );
      if (node.numbering) {
        labels.push(
          h(
            "text",
            {
              x: center.x,
              y: center.y + node.cell * 0.08,
              "text-anchor": "middle",
              "font-size": node.cell * 0.22,
            },
            `${String(c + 1).padStart(2, "0")}${String(r + 1).padStart(2, "0")}`,
          ),
        );
      }
    }
  }
  return h(
    "g",
    {},
    h("g", attrs, ...cells),
    labels.length
      ? h("g", { fill: attrs.stroke ?? "#1b1b1f", "font-family": "Noto Sans" }, ...labels)
      : null,
  );
}

function renderRepeat(node: Extract<Node, { type: "repeat" }>, s: State): SvgEl {
  const bound = boundString(node, "count", s.ctx);
  const parsed = bound !== undefined ? Number.parseInt(bound, 10) : Number.NaN;
  const count = Math.max(0, Math.min(200, Number.isFinite(parsed) ? parsed : node.count));
  const size = nodeSize(node.child);
  const items: SvgEl[] = [];
  for (let i = 0; i < count; i++) {
    let dx = 0;
    let dy = 0;
    if (node.layout === "row") dx = i * (size.w + node.spacing);
    else if (node.layout === "column") dy = i * (size.h + node.spacing);
    else {
      // Arc: spread over 120° around a centre below the first item.
      const radius = Math.max(size.w, size.h) * 2 + node.spacing * 4;
      const a = ((count > 1 ? i / (count - 1) : 0.5) - 0.5) * ((Math.PI * 2) / 3);
      dx = radius * Math.sin(a);
      dy = radius * (1 - Math.cos(a));
    }
    const child = renderNode(node.child, s, `${node.id}_${i}`);
    if (child) items.push(h("g", { transform: `translate(${num(dx)} ${num(dy)})` }, child));
  }
  return h("g", {}, ...items);
}

function renderChildren(group: GroupNode, s: State): SvgEl {
  // Nodes used as masks by siblings are drawn only inside their <mask>.
  const maskIds = new Set(group.children.map((c) => c.mask).filter((m): m is string => !!m));
  const out: SvgEl[] = [];
  for (const child of group.children) {
    if (maskIds.has(child.id)) {
      if (s.ctx.target === "editor" && s.paint === "normal" && child.visible) {
        // Show mask shapes faintly in the editor so they stay selectable.
        const ghost = renderNode({ ...child, mask: undefined, effects: [] }, s);
        if (ghost) out.push(h("g", { opacity: 0.25, "data-mask-shape": "true" }, ghost));
      }
      continue;
    }
    const el = renderNode(child, s);
    if (!el) continue;
    const maskNode = child.mask ? group.children.find((c) => c.id === child.mask) : undefined;
    if (maskNode && s.paint === "normal") {
      const id = `${s.ctx.idPrefix}m_${child.id}`;
      const white = renderNode(
        { ...maskNode, effects: [] },
        { ...s, paint: child.maskMode === "subtract" ? "black" : "white" },
        undefined,
        true,
      );
      const size = nodeSize(group);
      const pad = 1000;
      s.defs.add(
        h(
          "mask",
          {
            id,
            maskUnits: "userSpaceOnUse",
            x: -pad,
            y: -pad,
            width: size.w + 2 * pad,
            height: size.h + 2 * pad,
          },
          child.maskMode === "subtract"
            ? h("rect", {
                x: -pad,
                y: -pad,
                width: size.w + 2 * pad,
                height: size.h + 2 * pad,
                fill: "#fff",
              })
            : null,
          white,
        ),
      );
      out.push(h("g", { mask: `url(#${id})` }, el));
    } else out.push(el);
  }
  return h("g", {}, ...out);
}

/** Renders one node with its transform, effects and data-node-id for hit testing. */
export function renderNode(node: Node, s: State, idSuffix?: string, force = false): SvgEl | null {
  if (!force && !isIncluded(node, s.ctx)) return null;
  const shape = renderShape(node, s);
  if (!shape) return null;
  const effects = s.paint === "normal" ? node.effects : [];
  let filter: string | undefined;
  if (effects.length) {
    const id = `${s.ctx.idPrefix}f_${node.id}${idSuffix ? `_${idSuffix}` : ""}`;
    s.defs.add(effectFilter(id, effects));
    filter = `url(#${id})`;
  }
  const visibleOverride = boundString(node, "visible", s.ctx);
  if (visibleOverride !== undefined && /^(false|0|no|)$/i.test(visibleOverride.trim())) return null;
  return h(
    "g",
    {
      transform: transformAttr(node),
      filter,
      "data-node-id": s.ctx.target === "editor" ? node.id : undefined,
    },
    shape,
  );
}

export interface RenderedSide {
  defs: SvgEl[];
  content: SvgEl;
}

/** Renders a component side into content + defs, in mm with origin at the trim corner. */
export function renderSide(
  component: Component,
  side: "face" | "back",
  ctx: RenderContext,
): RenderedSide {
  const root = side === "face" ? component.face : component.back;
  const s: State = { ctx, defs: new Defs(), paint: "normal" };
  const content = root ? (renderNode(root, s) ?? h("g")) : h("g");
  if (ctx.variant === "bw" && ctx.target !== "editor") {
    const id = `${ctx.idPrefix}bw`;
    s.defs.add(h("filter", { id }, h("feColorMatrix", { type: "saturate", values: 0 })));
    return { defs: s.defs.items, content: h("g", { filter: `url(#${id})` }, content) };
  }
  return { defs: s.defs.items, content };
}

/** Standalone SVG of a side including bleed, clipped to the bleed box. */
export function renderComponentSvg(
  component: Component,
  side: "face" | "back",
  ctx: RenderContext,
  options: { bleed?: boolean } = {},
): SvgEl {
  const b = options.bleed === false ? 0 : component.bleed;
  const w = component.width + 2 * b;
  const hgt = component.height + 2 * b;
  const { defs, content } = renderSide(component, side, ctx);
  const clipId = `${ctx.idPrefix}clip`;
  return h(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      width: `${num(w)}mm`,
      height: `${num(hgt)}mm`,
      viewBox: `${num(-b)} ${num(-b)} ${num(w)} ${num(hgt)}`,
    },
    h(
      "defs",
      {},
      h("clipPath", { id: clipId }, h("rect", { x: -b, y: -b, width: w, height: hgt })),
      ...defs,
    ),
    h("g", { "clip-path": `url(#${clipId})` }, content),
  );
}
