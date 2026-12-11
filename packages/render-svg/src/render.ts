import {
  isRectShape,
  nodeSize,
  outlinePath,
  type Component,
  type GroupNode,
  type Node,
} from "@ttb/core";
import type { RenderContext } from "./context";
import { effectFilter } from "./effects";
import { h, num, type SvgEl } from "./el";
import { NODE_RENDERERS } from "./render-nodes";
import { renderTextOnPath, textPathOf } from "./render-text-path";
import { withBoundProps } from "./boundProps";
import { cardMechanics, mechanicsView } from "./mechanics";
import { Defs, isIncluded, boundString, transformAttr, type RenderState } from "./state";

export { isIncluded } from "./state";

const MASK_PAD = 1000;

function renderShape(node: Node, s: RenderState): SvgEl | null {
  if (node.type === "group") return renderChildren(node, s);
  const render = NODE_RENDERERS[node.type] as (n: Node, s: RenderState) => SvgEl | null;
  return render(node, s);
}

/** Ids of children that serve as masks for their siblings. */
function maskIds(group: GroupNode): Set<string> {
  return new Set(group.children.map((c) => c.mask).filter((m): m is string => !!m));
}

/** Mask shapes show faintly in the editor so they stay selectable. */
function maskGhost(shape: Node, s: RenderState): SvgEl | null {
  if (s.ctx.target !== "editor" || s.paint !== "normal" || !shape.visible) return null;
  const ghost = renderNode({ ...shape, mask: undefined, effects: [] }, s);
  return ghost ? h("g", { opacity: 0.25, "data-mask-shape": "true" }, ghost) : null;
}

/** Defines a <mask> for `child` from its mask sibling and wraps the element in it. */
function applyMask(el: SvgEl, child: Node, group: GroupNode, s: RenderState): SvgEl {
  const shape = child.mask ? group.children.find((c) => c.id === child.mask) : undefined;
  if (!shape || s.paint !== "normal") return el;
  const subtract = child.maskMode === "subtract";
  const id = `${s.ctx.idPrefix}m_${child.id}`;
  const size = nodeSize(group);
  const area = {
    x: -MASK_PAD,
    y: -MASK_PAD,
    width: size.w + 2 * MASK_PAD,
    height: size.h + 2 * MASK_PAD,
  };
  const content = renderNode(
    { ...shape, effects: [] },
    { ...s, paint: subtract ? "black" : "white" },
    undefined,
    true,
  );
  s.defs.add(
    h(
      "mask",
      { id, maskUnits: "userSpaceOnUse", ...area },
      subtract ? h("rect", { ...area, fill: "#fff" }) : null,
      content,
    ),
  );
  return h("g", { mask: `url(#${id})` }, el);
}

/** Text on a sibling path follows the path's transform instead of its own. */
function renderChild(child: Node, group: GroupNode, s: RenderState): SvgEl | null {
  const path = textPathOf(child, group);
  if (!path || child.type !== "text") return renderNode(child, s);
  if (!isIncluded(child, s.ctx) || isHiddenByData(child, s)) return null;
  return h(
    "g",
    {
      transform: transformAttr(path),
      "data-node-id": s.ctx.target === "editor" ? child.id : undefined,
    },
    renderTextOnPath(child, path, s),
  );
}

function renderChildren(group: GroupNode, s: RenderState): SvgEl {
  const masks = maskIds(group);
  const out: SvgEl[] = [];
  for (const child of group.children) {
    const el = masks.has(child.id) ? maskGhost(child, s) : renderChild(child, group, s);
    if (!el) continue;
    out.push(masks.has(child.id) ? el : applyMask(el, child, group, s));
  }
  return h("g", {}, ...out);
}

function isHiddenByData(node: Node, s: RenderState): boolean {
  const v = boundString(node, "visible", s.ctx);
  return v !== undefined && /^(false|0|no|)$/i.test(v.trim());
}

function filterFor(node: Node, s: RenderState, idSuffix?: string): string | undefined {
  if (s.paint !== "normal" || !node.effects.length) return undefined;
  const id = `${s.ctx.idPrefix}f_${node.id}${idSuffix ? `_${idSuffix}` : ""}`;
  s.defs.add(effectFilter(id, node.effects));
  return `url(#${id})`;
}

/** A joint pose goes outside the node's own transform (it moves the placed node). */
function withPose(own: string | undefined, pose: string | undefined): string | undefined {
  return pose && own ? `${pose} ${own}` : (pose ?? own);
}

/** Renders one node with its transform, effects and data-node-id for hit testing. */
export function renderNode(
  designed: Node,
  s: RenderState,
  idSuffix?: string,
  force = false,
): SvgEl | null {
  if (!force && !isIncluded(designed, s.ctx)) return null;
  if (isHiddenByData(designed, s) || s.mech?.hidden.has(designed.id)) return null;
  const node = withBoundProps(designed, s.ctx);
  const shape = renderShape(node, s);
  if (!shape) return null;
  const faded = s.mech?.faded?.ids.has(node.id) ? s.mech.faded.opacity : undefined;
  return h(
    "g",
    {
      transform: withPose(transformAttr(node), s.mech?.poses.get(node.id)),
      filter: filterFor(node, s, idSuffix),
      opacity: faded,
      "data-node-id": s.ctx.target === "editor" ? node.id : undefined,
    },
    shape,
  );
}

export interface RenderedSide {
  defs: SvgEl[];
  content: SvgEl;
}

function grayscale(content: SvgEl, s: RenderState): SvgEl {
  const id = `${s.ctx.idPrefix}bw`;
  s.defs.add(h("filter", { id }, h("feColorMatrix", { type: "saturate", values: 0 })));
  return h("g", { filter: `url(#${id})` }, content);
}

/** Renders a component side into content + defs, in mm with origin at the trim corner. */
export function renderSide(
  component: Component,
  side: "face" | "back",
  ctx: RenderContext,
): RenderedSide {
  const root = side === "face" ? component.face : component.back;
  const mode = side === "face" ? (ctx.mechanics ?? cardMechanics(component, ctx)) : undefined;
  const mech = mode ? mechanicsView(component, mode) : undefined;
  const s: RenderState = { ctx, defs: new Defs(), paint: "normal", renderNode, mech };
  const drawn = root ? (renderNode(root, s) ?? h("g")) : h("g");
  const content = mech?.marks ? h("g", {}, drawn, mech.marks) : drawn;
  const bw = ctx.variant === "bw" && ctx.target !== "editor";
  return { defs: s.defs.items, content: bw ? grayscale(content, s) : content };
}

/**
 * The bleed box for rectangles, with the card's rounded corners once trimmed;
 * any other shape is cut to its outline grown by the bleed.
 */
function bleedClip(component: Component, bleed: number, box: Record<string, number>): SvgEl {
  if (!isRectShape(component.shape)) return h("path", { d: outlinePath(component, bleed) });
  const r = bleed === 0 ? component.radius : 0;
  return h("rect", r > 0 ? { ...box, rx: r, ry: r } : box);
}

/** Standalone SVG of a side including bleed, clipped to the bleed box or the shape's outline. */
export function renderComponentSvg(
  component: Component,
  side: "face" | "back",
  ctx: RenderContext,
  options: { bleed?: boolean } = {},
): SvgEl {
  const b = options.bleed === false ? 0 : component.bleed;
  const box = { x: -b, y: -b, width: component.width + 2 * b, height: component.height + 2 * b };
  const { defs, content } = renderSide(component, side, ctx);
  const clipId = `${ctx.idPrefix}clip`;
  return h(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      width: `${num(box.width)}mm`,
      height: `${num(box.height)}mm`,
      viewBox: `${num(box.x)} ${num(box.y)} ${num(box.width)} ${num(box.height)}`,
    },
    h("defs", {}, h("clipPath", { id: clipId }, bleedClip(component, b, box)), ...defs),
    h("g", { "clip-path": `url(#${clipId})` }, content),
  );
}
