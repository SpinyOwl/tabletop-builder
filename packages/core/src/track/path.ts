import type { Point } from "../model/common";

/** One drawable piece of a path: a straight line or a cubic Bézier, absolute coordinates. */
export type Segment =
  | { kind: "line"; from: Point; to: Point }
  | { kind: "cubic"; from: Point; c1: Point; c2: Point; to: Point };

const TOKEN = /[MLHVCQZmlhvcqz]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g;
const ARGS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, Z: 0 };

const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
const lerp = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/** Commands with their numbers, implicit repeats expanded ("L1 2 3 4" → two L). */
function commands(d: string): { cmd: string; args: number[] }[] {
  const out: { cmd: string; args: number[] }[] = [];
  let cmd = "";
  let args: number[] = [];
  const flush = () => {
    const n = ARGS[cmd.toUpperCase()];
    if (n === undefined) return;
    if (n === 0) out.push({ cmd, args: [] });
    for (let i = 0; i + n <= args.length && n > 0; i += n) {
      // Pairs after a moveto are linetos.
      const c = i > 0 && cmd.toUpperCase() === "M" ? (cmd === "M" ? "L" : "l") : cmd;
      out.push({ cmd: c, args: args.slice(i, i + n) });
    }
  };
  for (const token of d.match(TOKEN) ?? []) {
    if (/[a-z]/i.test(token)) {
      flush();
      cmd = token;
      args = [];
    } else args.push(Number(token));
  }
  flush();
  return out;
}

/** Path data (M, L, H, V, C, Q, Z, absolute or relative) as line and cubic segments. */
export function pathSegments(d: string): Segment[] {
  const segs: Segment[] = [];
  let at: Point = { x: 0, y: 0 };
  let start = at;
  for (const { cmd, args } of commands(d)) {
    const rel = cmd === cmd.toLowerCase();
    const pt = (i: number): Point => {
      const p = { x: args[i]!, y: args[i + 1]! };
      return rel ? add(at, p) : p;
    };
    let to: Point;
    switch (cmd.toUpperCase()) {
      case "M":
        at = start = pt(0);
        continue;
      case "H":
        to = { x: (rel ? at.x : 0) + args[0]!, y: at.y };
        segs.push({ kind: "line", from: at, to });
        break;
      case "V":
        to = { x: at.x, y: (rel ? at.y : 0) + args[0]! };
        segs.push({ kind: "line", from: at, to });
        break;
      case "C":
        to = pt(4);
        segs.push({ kind: "cubic", from: at, c1: pt(0), c2: pt(2), to });
        break;
      case "Q": {
        const q = pt(0);
        to = pt(2);
        const c1 = lerp(at, q, 2 / 3);
        segs.push({ kind: "cubic", from: at, c1, c2: lerp(to, q, 2 / 3), to });
        break;
      }
      case "Z":
        to = start;
        segs.push({ kind: "line", from: at, to });
        break;
      default:
        to = pt(0);
        segs.push({ kind: "line", from: at, to });
    }
    at = to;
  }
  return segs;
}

export function segmentPoint(s: Segment, t: number): Point {
  if (s.kind === "line") return lerp(s.from, s.to, t);
  const a = lerp(lerp(s.from, s.c1, t), lerp(s.c1, s.c2, t), t);
  const b = lerp(lerp(s.c1, s.c2, t), lerp(s.c2, s.to, t), t);
  return lerp(a, b, t);
}

/** A point along a path and the direction it runs there, in degrees. */
export interface PathPoint extends Point {
  angle: number;
}

const SAMPLES_PER_SEGMENT = 64;

/** Polyline through the path, fine enough to measure and walk. */
function polyline(segs: Segment[]): Point[] {
  const pts: Point[] = [];
  for (const s of segs) {
    const steps = s.kind === "line" ? 1 : SAMPLES_PER_SEGMENT;
    if (!pts.length) pts.push(s.from);
    for (let i = 1; i <= steps; i++) pts.push(segmentPoint(s, i / steps));
  }
  return pts;
}

/** `count` points spread evenly by length from the path's start to its end. */
export function pointsAlong(d: string, count: number): PathPoint[] {
  const pts = polyline(pathSegments(d));
  if (pts.length < 2 || count < 1) return [];
  const lengths = [0];
  for (let i = 1; i < pts.length; i++) {
    lengths.push(
      lengths[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y),
    );
  }
  const total = lengths[lengths.length - 1]!;
  const out: PathPoint[] = [];
  let j = 1;
  for (let k = 0; k < count; k++) {
    const target = count === 1 ? 0 : (k / (count - 1)) * total;
    while (j < pts.length - 1 && lengths[j]! < target) j++;
    const a = pts[j - 1]!;
    const b = pts[j]!;
    const span = lengths[j]! - lengths[j - 1]!;
    const p = lerp(a, b, span ? (target - lengths[j - 1]!) / span : 0);
    out.push({ ...p, angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI });
  }
  return out;
}
