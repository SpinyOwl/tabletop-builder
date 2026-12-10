import { isTag, isText, type ChildNode } from "domhandler";
import { parseDocument } from "htmlparser2";
import type { LayoutBox, LayoutRun } from "./engine/types";
import { SOURCE_POS_ATTR } from "./prepare";

/** A text node of the prepared markup and the source tags around it, outermost first. */
interface TextPiece {
  text: string;
  tags: number[];
}

/** A text line the engine laid out, placed in block coordinates, and the piece it shows. */
interface PlacedRun {
  box: { x: number; y: number; width: number; height: number };
  piece: TextPiece | undefined;
}

export interface Point {
  x: number;
  y: number;
}

/** Text compared without white space or case: the engine collapses one and may transform the other. */
const squash = (text: string) => text.replace(/\s+/g, "").toLowerCase();

function textPieces(nodes: readonly ChildNode[], tags: number[], out: TextPiece[]): TextPiece[] {
  for (const node of nodes) {
    if (isText(node)) {
      const text = squash(node.data);
      if (text) out.push({ text, tags });
    } else if (isTag(node)) {
      const pos = Number(node.attribs[SOURCE_POS_ATTR] ?? NaN);
      textPieces(node.children, Number.isNaN(pos) ? tags : [...tags, pos], out);
    }
  }
  return out;
}

function flattenRuns(box: LayoutBox, out: { run: LayoutRun; box: LayoutBox }[] = []) {
  for (const run of box.runs) out.push({ run, box });
  for (const child of box.children) flattenRuns(child, out);
  return out;
}

/**
 * Pairs each laid-out run with the text node it shows: runs come in document
 * order, each the next stretch of some text node. A run that matches nothing
 * (generated content, a list marker) is left unpaired.
 */
function placeRuns(layout: LayoutBox, pieces: readonly TextPiece[]): Map<LayoutRun, PlacedRun> {
  const placed = new Map<LayoutRun, PlacedRun>();
  let at = 0;
  let used = 0;
  for (const { run, box } of flattenRuns(layout)) {
    const text = squash(run.text);
    const rect = { x: box.x + run.x, y: box.y + run.y, width: run.width, height: run.height };
    let found = -1;
    for (let i = at; i < pieces.length && found < 0; i++) {
      const from = i === at ? used : 0;
      if (text && pieces[i]!.text.indexOf(text, from) >= 0) found = i;
    }
    if (found < 0) {
      placed.set(run, { box: rect, piece: undefined });
      continue;
    }
    const piece = pieces[found]!;
    used = piece.text.indexOf(text, found === at ? used : 0) + text.length;
    at = found;
    placed.set(run, { box: rect, piece });
  }
  return placed;
}

const inside = (p: Point, r: PlacedRun["box"]) =>
  p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;

/** The deepest box under the point, and the boxes above it. */
function boxPath(box: LayoutBox, p: Point): LayoutBox[] {
  if (!inside(p, box)) return [];
  for (const child of [...box.children].reverse()) {
    const path = boxPath(child, p);
    if (path.length) return [box, ...path];
  }
  return [box];
}

/** The innermost source tag that holds every given text piece. */
function commonTag(pieces: readonly TextPiece[]): number | undefined {
  const [first, ...rest] = pieces;
  if (!first) return undefined;
  let depth = first.tags.length;
  for (const piece of rest) {
    let same = 0;
    while (same < depth && piece.tags[same] === first.tags[same]) same++;
    depth = same;
  }
  return depth > 0 ? first.tags[depth - 1] : undefined;
}

/** Text may pass its box by this much (mm) before it counts as overflow, as in the engine. */
const OVERFLOW_SLACK = 0.2;

/** The source offset of the tag whose text first runs past its box, if any does. */
export function locateOverflow(html: string, layout: LayoutBox): number | undefined {
  const placed = placeRuns(layout, textPieces(parseDocument(html).children, [], []));
  const past = flattenRuns(layout).find(
    ({ run, box }) =>
      run.x + run.width > box.width + OVERFLOW_SLACK ||
      run.y + run.height > box.height + OVERFLOW_SLACK,
  );
  return past && placed.get(past.run)?.piece?.tags.at(-1);
}

/**
 * The source offset of the tag shown at a point of a drawn block. `html` is
 * the block's markup prepared with `sourcePositions`, `layout` the engine's
 * layout of it, `point` in mm from the block's corner. A point on text gives
 * the tag around that text; a point on a box gives the tag that holds all of
 * the box's text; undefined when nothing there comes from the source.
 */
export function locateSource(html: string, layout: LayoutBox, point: Point): number | undefined {
  const pieces = textPieces(parseDocument(html).children, [], []);
  const placed = placeRuns(layout, pieces);
  const hit = [...placed.values()].find((r) => r.piece && inside(point, r.box));
  const tag = hit?.piece?.tags.at(-1);
  if (tag !== undefined) return tag;
  for (const box of boxPath(layout, point).reverse()) {
    const shown = flattenRuns(box).flatMap(({ run }) => placed.get(run)?.piece ?? []);
    const holder = commonTag(shown);
    if (holder !== undefined) return holder;
  }
  return undefined;
}
