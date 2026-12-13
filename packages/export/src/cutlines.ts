import {
  childrenOf,
  fastenerHole,
  holeOutline,
  nodeSize,
  outlinePath,
  stackLayer,
  type Template,
  type Node,
  type Part,
} from "@ttb/core";
import type { MechanicsMode } from "@ttb/render-svg";
import type { Sheet } from "./imposition";
import { IDENTITY, multiply, nodeMatrix, translate, type Matrix } from "./matrix";
import type { ExportCard } from "./plan";

/** Cut goes through the paper; score is a fold line. */
export type CutKind = "cut" | "score";

/** One line to cut: path data in mm, placed by `matrix` (trim or sheet coordinates). */
export interface CutLine {
  kind: CutKind;
  d: string;
  matrix: Matrix;
}

/** A visible face node with its transform in face coordinates and the part it belongs to. */
interface Placed {
  node: Node;
  matrix: Matrix;
  part?: string | undefined;
  /** The top-level face group it is in (its layer group on a layered card). */
  top: string;
}

function placedNodes(template: Template): Placed[] {
  const partOf = new Map(template.parts.flatMap((p) => p.nodes.map((id) => [id, p.id] as const)));
  const out: Placed[] = [];
  const visit = (node: Node, parent: Matrix, inherited: string | undefined, top?: string) => {
    for (const child of childrenOf(node)) {
      if (!child.visible) continue;
      const placed = {
        node: child,
        matrix: multiply(parent, nodeMatrix(child)),
        part: partOf.get(child.id) ?? inherited,
        top: top ?? child.id,
      };
      out.push(placed);
      visit(child, placed.matrix, placed.part, placed.top);
    }
  };
  visit(template.face, nodeMatrix(template.face), undefined);
  return out;
}

/** Which parts' nodes this print item draws (`undefined` = the card itself). */
function drawsPart(template: Template, mode: MechanicsMode | undefined) {
  const separate = new Set(template.parts.filter((p) => p.separate).map((p) => p.id));
  if (mode?.kind === "part") return (part: string | undefined) => part === mode.part;
  if (mode?.kind === "base") return (part: string | undefined) => !part || !separate.has(part);
  return () => true;
}

/** Closed outline of a shape node in its own coordinates. */
function shapeOutline(node: Node): string | undefined {
  switch (node.type) {
    case "rect":
      return outlinePath({ width: node.w, height: node.h, radius: node.style.radius ?? 0 });
    case "ellipse":
      return outlinePath({ width: node.w, height: node.h, radius: 0, shape: { kind: "ellipse" } });
    case "path":
    case "dieline":
      return node.d;
    case "hole":
      return holeOutline(node);
    default:
      return undefined;
  }
}

function area(node: Node): number {
  const { w, h } = nodeSize(node);
  return Math.abs(w * h * node.transform.scaleX * node.transform.scaleY);
}

/** The part's outline node: the one it names, or its largest shape. */
function partOutlineNode(part: Part, placed: readonly Placed[]): Placed | undefined {
  const own = placed.filter((p) => p.part === part.id && shapeOutline(p.node) !== undefined);
  if (part.outline !== "auto") return own.find((p) => p.node.id === part.outline);
  return own.reduce<Placed | undefined>(
    (best, p) => (!best || area(p.node) > area(best.node) ? p : best),
    undefined,
  );
}

function trimOutline(card: ExportCard, placed: readonly Placed[]): CutLine {
  const { template, mechanics } = card;
  const part =
    mechanics?.kind === "part" ? template.parts.find((p) => p.id === mechanics.part) : undefined;
  const node = part && partOutlineNode(part, placed);
  const d = node && shapeOutline(node.node);
  if (node && d) return { kind: "cut", d, matrix: node.matrix };
  return { kind: "cut", d: outlinePath(template), matrix: IDENTITY };
}

/** Pivot holes of turning separate parts, on the base and on the part itself. */
function holeCuts(card: ExportCard): CutLine[] {
  const { template, mechanics } = card;
  const separate = new Set(template.parts.filter((p) => p.separate).map((p) => p.id));
  const face = nodeMatrix(template.face);
  return template.joints.flatMap((joint): CutLine[] => {
    if (joint.type !== "rotate" || !separate.has(joint.part)) return [];
    const here =
      mechanics?.kind === "base" || (mechanics?.kind === "part" && mechanics.part === joint.part);
    const r = fastenerHole(joint.fastener) / 2;
    if (!here || r <= 0) return [];
    const circle = { width: 2 * r, height: 2 * r, radius: 0, shape: { kind: "ellipse" as const } };
    const at = translate(joint.pivot.x - r, joint.pivot.y - r);
    return [{ kind: "cut", d: outlinePath(circle), matrix: multiply(face, at) }];
  });
}

/** Windows (subtract masks), holes and dieline layers of what this item draws. */
function innerCuts(card: ExportCard, placed: readonly Placed[]): CutLine[] {
  const draws = drawsPart(card.template, card.mechanics);
  const byId = new Map(placed.map((p) => [p.node.id, p]));
  const windows = new Set<string>();
  return placed.flatMap(({ node, matrix, part }): CutLine[] => {
    if (!draws(part)) return [];
    if (node.type === "dieline")
      return [{ kind: node.kind === "cut" ? "cut" : "score", d: node.d, matrix }];
    if (node.type === "hole") return [{ kind: "cut", d: holeOutline(node), matrix }];
    const mask = node.mask && node.maskMode === "subtract" ? byId.get(node.mask) : undefined;
    const d = mask && !windows.has(mask.node.id) && shapeOutline(mask.node);
    if (!mask || !d) return [];
    windows.add(mask.node.id);
    return [{ kind: "cut", d, matrix: mask.matrix }];
  });
}

/** A layer piece cuts only what is on its layer; any other item cuts everything. */
function onItsLayer(card: ExportCard, placed: Placed[]): Placed[] {
  const ply = card.plies?.kind === "only" ? card.plies.ply : undefined;
  const group = ply && stackLayer(card.template, ply)?.group.id;
  return group ? placed.filter((p) => p.top === group) : placed;
}

/**
 * Every line to cut one print item along, in its trim coordinates: the outer
 * outline (a part's own shape for a separate part), pivot holes, windows,
 * holes and dieline layers. Ancestors' moves, turns and scales are all in the matrix.
 */
export function cardCuts(card: ExportCard): CutLine[] {
  const placed = onItsLayer(card, placedNodes(card.template));
  return [trimOutline(card, placed), ...holeCuts(card), ...innerCuts(card, placed)];
}

/**
 * The cut lines of a whole sheet in sheet coordinates; `cards` = the items it
 * was laid out from. Tiles of a large board and its assembly page have none:
 * tiles are trimmed at their crop marks and glued, not die-cut.
 */
export function sheetCuts(sheet: Sheet, cards: readonly ExportCard[]): CutLine[] {
  if (sheet.tile || sheet.assembly) return [];
  return sheet.placements.flatMap((placement) => {
    const card = cards[placement.item];
    if (!card) return [];
    const at = translate(placement.x, placement.y);
    return cardCuts(card).map((line) => ({ ...line, matrix: multiply(at, line.matrix) }));
  });
}
