import type { GroupNode, Node, PathNode, TextNode } from "@ttb/core";
import { h, type SvgEl } from "./el";
import { withBoundText } from "./render-text";
import { paintColor, type RenderState } from "./state";
import { atomize, type Atom } from "./text";

/** The sibling path a text node is laid along, if any. */
export function textPathOf(node: Node, group: GroupNode): PathNode | undefined {
  if (node.type !== "text" || !node.onPath) return undefined;
  const path = group.children.find((c) => c.id === node.onPath);
  return path?.type === "path" ? path : undefined;
}

/** SVG text paths hold glyphs only, so icons fall back to their :code:. */
function atomSpan(atom: Atom, node: TextNode, s: RenderState): SvgEl {
  if (atom.kind === "break" || atom.kind === "space") return h("tspan", {}, " ");
  if (atom.kind === "icon") return h("tspan", {}, `:${atom.code}:`);
  return h(
    "tspan",
    {
      "font-weight": atom.style.bold ? Math.max(700, node.textStyle.weight) : undefined,
      "font-style": atom.style.italic ? "italic" : undefined,
      fill: atom.style.color && s.paint === "normal" ? atom.style.color : undefined,
    },
    atom.text,
  );
}

const ALIGN = {
  start: { anchor: "start", offset: "0%" },
  center: { anchor: "middle", offset: "50%" },
  end: { anchor: "end", offset: "100%" },
  justify: { anchor: "start", offset: "0%" },
} as const;

/** Text laid along a path (arcs on cards and tokens), in the path's coordinates. */
export function renderTextOnPath(source: TextNode, path: PathNode, s: RenderState): SvgEl {
  const { node, ctx } = withBoundText(source, s.ctx);
  const id = `${ctx.idPrefix}tp_${source.id}`;
  s.defs.add(h("path", { id, d: path.d }));
  const ts = source.textStyle;
  const align = ALIGN[ts.align];
  const spans = atomize(node.content, ctx).map((a) => atomSpan(a, source, s));
  return h(
    "text",
    {
      "font-family": ts.font,
      "font-size": ts.size,
      "font-weight": ts.weight !== 400 ? ts.weight : undefined,
      "letter-spacing": ts.letterSpacing || undefined,
      fill: paintColor(ts.fill, s.paint),
      "xml:space": "preserve",
    },
    h(
      "textPath",
      { href: `#${id}`, startOffset: align.offset, "text-anchor": align.anchor },
      ...spans,
    ),
  );
}
