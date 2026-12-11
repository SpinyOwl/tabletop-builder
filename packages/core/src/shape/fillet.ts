import type { Point, Segment, Subpath } from "../path/types";

type Cubic = Extract<Segment, { kind: "cubic" }>;

/** A segment with its start, so it can be cut from either end. */
interface Piece {
  from: Point;
  segment: Segment;
}

const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
const add = (a: Point, b: Point, k = 1): Point => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const length = (v: Point) => Math.hypot(v.x, v.y);
const lerp = (a: Point, b: Point, t: number): Point => add(a, sub(b, a), t);
const SEARCH_STEPS = 32;

function unit(v: Point): Point | undefined {
  const l = length(v);
  return l > 1e-9 ? { x: v.x / l, y: v.y / l } : undefined;
}

function cubicAt(from: Point, s: Cubic, t: number): Point {
  const a = lerp(from, s.c1, t);
  const b = lerp(s.c1, s.c2, t);
  const c = lerp(s.c2, s.to, t);
  return lerp(lerp(a, b, t), lerp(b, c, t), t);
}

/** The part of a cubic between t0 and t1 (de Casteljau). */
function cubicPart(from: Point, s: Cubic, t0: number, t1: number): Piece {
  const at = (t: number) => cubicAt(from, s, t);
  const derivative = (t: number): Point => {
    const u = 1 - t;
    const d1 = sub(s.c1, from);
    const d2 = sub(s.c2, s.c1);
    const d3 = sub(s.to, s.c2);
    return {
      x: 3 * (u * u * d1.x + 2 * u * t * d2.x + t * t * d3.x),
      y: 3 * (u * u * d1.y + 2 * u * t * d2.y + t * t * d3.y),
    };
  };
  const k = (t1 - t0) / 3;
  const p0 = at(t0);
  const p3 = at(t1);
  return {
    from: p0,
    segment: {
      kind: "cubic",
      c1: add(p0, derivative(t0), k),
      c2: add(p3, derivative(t1), -k),
      to: p3,
    },
  };
}

/** Curve parameter at which a cubic is `distance` away from its start (or end). */
function parameterAt(from: Point, s: Cubic, distance: number, fromEnd: boolean): number {
  const anchor = fromEnd ? s.to : from;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < SEARCH_STEPS; i++) {
    const mid = (lo + hi) / 2;
    const t = fromEnd ? 1 - mid : mid;
    if (length(sub(cubicAt(from, s, t), anchor)) < distance) lo = mid;
    else hi = mid;
  }
  const mid = (lo + hi) / 2;
  return fromEnd ? 1 - mid : mid;
}

/** Shortens a piece by `start` mm at its beginning and `end` mm at its end. */
function trim(piece: Piece, start: number, end: number): Piece {
  const { from, segment } = piece;
  if (segment.kind === "line") {
    const dir = unit(sub(segment.to, from));
    // A zero-length side has no corners cut from it (it has no tangent), so it stays as is.
    if (!dir) return piece;
    return {
      from: add(from, dir, start),
      segment: { kind: "line", to: add(segment.to, dir, -end) },
    };
  }
  const t0 = start > 0 ? parameterAt(from, segment, start, false) : 0;
  const t1 = end > 0 ? parameterAt(from, segment, end, true) : 1;
  return cubicPart(from, segment, t0, t1);
}

/** Direction in which a piece leaves its start, or arrives at its end (pointing back). */
function tangent(piece: Piece, atEnd: boolean): Point | undefined {
  const { from, segment } = piece;
  if (segment.kind === "line") return unit(atEnd ? sub(from, segment.to) : sub(segment.to, from));
  const candidates = atEnd ? [segment.c2, segment.c1, from] : [segment.c1, segment.c2, segment.to];
  const anchor = atEnd ? segment.to : from;
  for (const c of candidates) {
    const u = unit(sub(c, anchor));
    if (u) return u;
  }
  return undefined;
}

const chord = (piece: Piece) => length(sub(piece.segment.to, piece.from));

interface Corner {
  /** Distance cut from each side of the corner. */
  cut: number;
  /** Handle length of the arc that replaces it. */
  handle: number;
}

/** How a corner between two pieces is rounded with radius r, or undefined when it can't be. */
function cornerCut(incoming: Piece, outgoing: Piece, radius: number): Corner | undefined {
  const u = tangent(incoming, true);
  const v = tangent(outgoing, false);
  if (!u || !v) return undefined;
  const angle = Math.acos(Math.max(-1, Math.min(1, u.x * v.x + u.y * v.y)));
  if (angle < 1e-3 || angle > Math.PI - 1e-3) return undefined;
  const limit = Math.min(chord(incoming), chord(outgoing)) / 2;
  const cut = Math.min(radius / Math.tan(angle / 2), limit);
  const r = cut * Math.tan(angle / 2);
  const turn = Math.PI - angle;
  return { cut, handle: (4 / 3) * Math.tan(turn / 4) * r };
}

/**
 * Rounds the corners of a closed subpath: `radii[i]` is the radius at the
 * start of segment i. Each rounded corner becomes a circular-arc cubic.
 */
export function filletSubpath(subpath: Subpath, radii: readonly number[]): Subpath {
  const pieces: Piece[] = [];
  let pen = subpath.start;
  for (const segment of subpath.segments) {
    pieces.push({ from: pen, segment });
    pen = segment.to;
  }
  const n = pieces.length;
  const corners = pieces.map((piece, i) =>
    (radii[i] ?? 0) > 0 ? cornerCut(pieces[(i - 1 + n) % n]!, piece, radii[i]!) : undefined,
  );
  if (corners.every((c) => !c)) return subpath;
  const out: Segment[] = [];
  let start: Point | undefined;
  for (let i = 0; i < n; i++) {
    const before = corners[i];
    const after = corners[(i + 1) % n];
    const cut = trim(pieces[i]!, before?.cut ?? 0, after?.cut ?? 0);
    start ??= cut.from;
    out.push(cut.segment);
    if (after)
      out.push(arcAcross({ trimmed: cut, original: pieces[i]! }, pieces[(i + 1) % n]!, after));
  }
  return { start: start!, segments: out, closed: true };
}

/**
 * The arc from the end of a trimmed piece to the trimmed start of the next one.
 * A side used up whole by its two corners has no direction left, so the
 * untrimmed piece gives it.
 */
function arcAcross(
  before: { trimmed: Piece; original: Piece },
  next: Piece,
  corner: Corner,
): Segment {
  const { trimmed, original } = before;
  const end = trim(next, corner.cut, 0);
  const u = tangent(trimmed, true) ?? tangent(original, true)!;
  const v = tangent(end, false) ?? tangent(next, false)!;
  return {
    kind: "cubic",
    c1: add(trimmed.segment.to, u, -corner.handle),
    c2: add(end.from, v, -corner.handle),
    to: end.from,
  };
}
