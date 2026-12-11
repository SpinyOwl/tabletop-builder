import { trackSpaces, type TrackNode, type TrackSpace } from "@ttb/core";
import { h, num, type SvgEl } from "./el";
import { paintAttrs, paintColor, type RenderState } from "./state";

const INK = "#3b3428";
/** Label size as a fraction of the space; highlighted spaces print larger and bold. */
const LABEL = { size: 0.34, highlight: 0.4 };
/** Circles leave a small gap between neighbours. */
const CIRCLE = 0.45;

/** Outline of one space centred on the origin. */
function spaceShape(node: TrackNode, fill: string): SvgEl {
  const half = node.size / 2;
  if (node.shape === "circle") return h("circle", { r: node.size * CIRCLE, fill });
  if (node.shape === "square") {
    return h("rect", { x: -half, y: -half, width: node.size, height: node.size, fill });
  }
  const r = node.size / Math.sqrt(3);
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${num(r * Math.cos(a))},${num(r * Math.sin(a))}`;
  });
  return h("polygon", { points: pts.join(" "), fill });
}

function spaceLabel(node: TrackNode, space: TrackSpace, s: RenderState): SvgEl {
  const size = node.size * (space.highlight ? LABEL.highlight : LABEL.size);
  // The space is turned along the path; an upright label turns back.
  const upright = !node.rotateLabels && space.angle !== 0;
  return h(
    "text",
    {
      transform: upright ? `rotate(${num(-space.angle)})` : undefined,
      "text-anchor": "middle",
      "dominant-baseline": "central",
      "font-size": size,
      "font-weight": space.highlight ? 700 : 500,
      fill: paintColor(node.style.stroke ?? INK, s.paint),
    },
    space.label,
  );
}

/** One space: its shape turned along the path, and its number. */
function renderSpace(node: TrackNode, space: TrackSpace, s: RenderState): SvgEl {
  const fill = paintColor(space.highlight ? node.highlight : node.fill, s.paint);
  return h(
    "g",
    { transform: `translate(${num(space.x)} ${num(space.y)}) rotate(${num(space.angle)})` },
    spaceShape(node, fill),
    spaceLabel(node, space, s),
  );
}

export function renderTrack(node: TrackNode, s: RenderState): SvgEl {
  const attrs = paintAttrs({ stroke: INK, strokeWidth: 0.3, ...node.style }, s.paint);
  return h(
    "g",
    { ...attrs, fill: undefined, "font-family": "Noto Sans" },
    ...trackSpaces(node).map((space) => renderSpace(node, space, s)),
  );
}
