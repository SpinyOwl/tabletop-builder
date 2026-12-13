import {
  holeOutline,
  holesByPiece,
  nodeSize,
  type HoleNode,
  type Node,
  type Template,
} from "@ttb/core";
import { h, type SvgEl } from "./el";
import type { RenderState } from "./state";

const MASK_PAD = 1000;
const GUIDE_COLOR = "#d0302f";

/** Piece roots that have holes, for an unlayered or layered face; undefined when it has none. */
export function holeView(template: Template): ReadonlySet<string> | undefined {
  const pieces = holesByPiece(template);
  return pieces.size ? new Set(pieces.keys()) : undefined;
}

/**
 * A hole draws only in a hole pass: black in its piece's mask, a dashed
 * frame in the editor's guide pass; it draws nothing on the card itself.
 */
export function renderHole(node: HoleNode, s: RenderState): SvgEl | null {
  const d = holeOutline(node);
  if (s.holePass?.kind === "mask") return h("path", { d, fill: "#000" });
  if (s.holePass?.kind !== "guide") return null;
  return h("path", {
    d,
    fill: GUIDE_COLOR,
    "fill-opacity": 0.08,
    stroke: GUIDE_COLOR,
    "stroke-width": 0.25,
    "stroke-dasharray": "1 0.6",
    "data-hole": "true",
  });
}

/** Whether a hole pass skips a node: everything but groups and the current piece's holes. */
export function isSkippedByHolePass(node: Node, s: RenderState): boolean {
  const pass = s.holePass;
  if (!pass) return false;
  if (node.id !== pass.piece && s.holes?.has(node.id)) return true;
  return node.type !== "group" && node.type !== "hole";
}

/**
 * Cuts a piece's holes out of its drawing; the editor also gets each hole's
 * dashed frame on top so it stays visible and selectable.
 */
export function cutHoles(
  node: Node,
  shape: SvgEl,
  s: RenderState,
  draw: (s: RenderState) => SvgEl | null,
): SvgEl {
  if (s.holePass || s.paint !== "normal" || !s.holes?.has(node.id)) return shape;
  const id = `${s.ctx.idPrefix}h_${node.id}`;
  const size = nodeSize(node);
  const area = {
    x: -MASK_PAD,
    y: -MASK_PAD,
    width: size.w + 2 * MASK_PAD,
    height: size.h + 2 * MASK_PAD,
  };
  const piece = node.id;
  const holes = draw({ ...s, paint: "black", holePass: { kind: "mask", piece } });
  s.defs.add(
    h(
      "mask",
      { id, maskUnits: "userSpaceOnUse", ...area },
      h("rect", { ...area, fill: "#fff" }),
      holes,
    ),
  );
  const guide =
    s.ctx.target === "editor"
      ? draw({ ...s, paint: "white", holePass: { kind: "guide", piece } })
      : null;
  return h("g", {}, h("g", { mask: `url(#${id})` }, shape), guide);
}
