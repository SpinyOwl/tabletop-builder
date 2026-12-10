import { apply, IDENTITY, type Matrix } from "./matrix";

export interface Pt {
  x: number;
  y: number;
}

/** A run of straight segments; `closed` joins the last point back to the first. */
export interface Polyline {
  points: Pt[];
  closed: boolean;
}

/** Largest distance (mm) a straight segment may stray from the curve it replaces. */
const TOLERANCE = 0.05;

const ARG_COUNT: Record<string, number> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  T: 2,
  A: 7,
  Z: 0,
};

/** Commands with absolute arguments, one per segment; repeated arguments are split up. */
function tokenize(d: string): { cmd: string; rel: boolean; args: number[] }[] {
  const out: { cmd: string; rel: boolean; args: number[] }[] = [];
  for (const [, letter, body] of d.matchAll(/([MLHVCSQTAZ])([^MLHVCSQTAZ]*)/gi)) {
    const cmd = letter!.toUpperCase();
    const rel = letter !== cmd;
    const nums = (body!.match(/[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?/gi) ?? []).map(Number);
    const n = ARG_COUNT[cmd]!;
    if (n === 0) {
      out.push({ cmd, rel, args: [] });
      continue;
    }
    for (let i = 0; i + n <= nums.length; i += n) {
      // Extra pairs after a moveto are linetos.
      const next = cmd === "M" && i > 0 ? "L" : cmd;
      out.push({ cmd: next, rel, args: nums.slice(i, i + n) });
    }
  }
  return out;
}

const MAX_SEGMENTS = 256;
const clampSegments = (n: number) => Math.max(1, Math.min(MAX_SEGMENTS, Math.ceil(n)));

/** Segments for a curve whose control polygon is `hull` mm long. */
const curveSegments = (hull: number) => clampSegments(Math.sqrt(hull / TOLERANCE));

/** Segments for an arc: each chord strays r·(1 − cos(θ/2)) ≈ r·θ²/8 from it. */
const arcSegments = (sweep: number, radius: number) =>
  clampSegments(Math.abs(sweep) / Math.sqrt((8 * TOLERANCE) / radius));

function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt): Pt[] {
  const hull =
    Math.hypot(p1.x - p0.x, p1.y - p0.y) +
    Math.hypot(p2.x - p1.x, p2.y - p1.y) +
    Math.hypot(p3.x - p2.x, p3.y - p2.y);
  const n = curveSegments(hull);
  return Array.from({ length: n }, (_, k) => {
    const t = (k + 1) / n;
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const e = t * t * t;
    return {
      x: a * p0.x + b * p1.x + c * p2.x + e * p3.x,
      y: a * p0.y + b * p1.y + c * p2.y + e * p3.y,
    };
  });
}

const quadToCubic = (p0: Pt, q: Pt, p3: Pt): [Pt, Pt] => [
  { x: p0.x + (2 / 3) * (q.x - p0.x), y: p0.y + (2 / 3) * (q.y - p0.y) },
  { x: p3.x + (2 / 3) * (q.x - p3.x), y: p3.y + (2 / 3) * (q.y - p3.y) },
];

interface ArcArgs {
  rx: number;
  ry: number;
  angle: number;
  large: boolean;
  sweep: boolean;
}

/** SVG elliptical arc (endpoint form, spec F.6.5) as points after the start. */
function arc(p0: Pt, { rx: rx0, ry: ry0, angle, large, sweep }: ArcArgs, p: Pt): Pt[] {
  if (rx0 === 0 || ry0 === 0 || (p0.x === p.x && p0.y === p.y)) return [p];
  const phi = (angle * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (p0.x - p.x) / 2;
  const dy = (p0.y - p.y) / 2;
  const x1 = cos * dx + sin * dy;
  const y1 = -sin * dx + cos * dy;
  let rx = Math.abs(rx0);
  let ry = Math.abs(ry0);
  const grow = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (grow > 1) {
    rx *= Math.sqrt(grow);
    ry *= Math.sqrt(grow);
  }
  const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cx1 = (k * rx * y1) / ry;
  const cy1 = (-k * ry * x1) / rx;
  const cx = cos * cx1 - sin * cy1 + (p0.x + p.x) / 2;
  const cy = sin * cx1 + cos * cy1 + (p0.y + p.y) / 2;
  const theta = Math.atan2((y1 - cy1) / ry, (x1 - cx1) / rx);
  let delta = Math.atan2((-y1 - cy1) / ry, (-x1 - cx1) / rx) - theta;
  if (sweep && delta < 0) delta += 2 * Math.PI;
  if (!sweep && delta > 0) delta -= 2 * Math.PI;
  const n = arcSegments(delta, Math.max(rx, ry));
  return Array.from({ length: n }, (_, i) => {
    if (i === n - 1) return p;
    const t = theta + (delta * (i + 1)) / n;
    const ex = rx * Math.cos(t);
    const ey = ry * Math.sin(t);
    return { x: cx + cos * ex - sin * ey, y: cy + sin * ex + cos * ey };
  });
}

type Control = { at: Pt; kind: "cubic" | "quad" } | undefined;

/** Pen state while walking a path. */
interface Pen {
  pos: Pt;
  start: Pt;
  control: Control;
}

type Step =
  { kind: "move"; to: Pt } | { kind: "close" } | { kind: "draw"; points: Pt[]; control?: Control };

/** What one command does from the pen's state; smooth curves mirror the last control of their kind. */
function step(pen: Pen, cmd: string, rel: boolean, args: number[]): Step {
  const { pos, control } = pen;
  const o = rel ? pos : { x: 0, y: 0 };
  const pt = (i: number): Pt => ({ x: o.x + args[i]!, y: o.y + args[i + 1]! });
  const mirror = (kind: "cubic" | "quad"): Pt =>
    control?.kind === kind ? { x: 2 * pos.x - control.at.x, y: 2 * pos.y - control.at.y } : pos;
  const quad = (q: Pt, end: Pt): Step => ({
    kind: "draw",
    points: cubic(pos, ...quadToCubic(pos, q, end), end),
    control: { at: q, kind: "quad" },
  });
  switch (cmd) {
    case "M":
      return { kind: "move", to: pt(0) };
    case "Z":
      return { kind: "close" };
    case "L":
      return { kind: "draw", points: [pt(0)] };
    case "H":
      return { kind: "draw", points: [{ x: o.x + args[0]!, y: pos.y }] };
    case "V":
      return { kind: "draw", points: [{ x: pos.x, y: o.y + args[0]! }] };
    case "C":
      return {
        kind: "draw",
        points: cubic(pos, pt(0), pt(2), pt(4)),
        control: { at: pt(2), kind: "cubic" },
      };
    case "S":
      return {
        kind: "draw",
        points: cubic(pos, mirror("cubic"), pt(0), pt(2)),
        control: { at: pt(0), kind: "cubic" },
      };
    case "Q":
      return quad(pt(0), pt(2));
    case "T":
      return quad(mirror("quad"), pt(0));
    default: {
      const [rx, ry, angle, large, sweep] = args as [number, number, number, number, number];
      const shape = { rx, ry, angle, large: large !== 0, sweep: sweep !== 0 };
      return { kind: "draw", points: arc(pos, shape, pt(5)) };
    }
  }
}

/**
 * SVG path data as polylines (curves and arcs cut into short straight
 * segments), every point moved by `matrix`. Used for DXF, which has no
 * Bézier curves in R12.
 */
export function flattenPath(d: string, matrix: Matrix = IDENTITY): Polyline[] {
  const lines: Polyline[] = [];
  let current: Polyline | undefined;
  const pen: Pen = { pos: { x: 0, y: 0 }, start: { x: 0, y: 0 }, control: undefined };
  for (const { cmd, rel, args } of tokenize(d)) {
    const next = step(pen, cmd, rel, args);
    pen.control = next.kind === "draw" ? next.control : undefined;
    if (next.kind === "move") {
      pen.pos = pen.start = next.to;
      current = undefined;
    } else if (next.kind === "close") {
      if (current) current.closed = true;
      current = undefined;
      pen.pos = pen.start;
    } else {
      if (!current) lines.push((current = { points: [pen.pos], closed: false }));
      current.points.push(...next.points);
      pen.pos = next.points.at(-1) ?? pen.pos;
    }
  }
  return lines.map((line) => ({
    ...line,
    points: line.points.map((p) => apply(matrix, p.x, p.y)),
  }));
}
