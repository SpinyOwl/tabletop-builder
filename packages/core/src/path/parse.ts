import { arcToCubics } from "./arc";
import type { Point, Segment, Subpath } from "./types";

export type { Point, Segment, Subpath } from "./types";

/** One command letter or number after optional separators; sticky, so reading stops at the first character that is neither. */
const TOKEN = /[\s,]*([MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/y;
const isCommand = (token: string) => /^[a-z]$/i.test(token);

/** Commands and numbers up to the end or the first character path data can't hold. */
function rawTokens(d: string): string[] {
  const out: string[] = [];
  TOKEN.lastIndex = 0;
  for (let match = TOKEN.exec(d); match; match = TOKEN.exec(d)) out.push(match[1]!);
  return out;
}

/** Number of arguments each command takes per repetition. */
const ARITY: Record<string, number> = {
  m: 2,
  l: 2,
  h: 1,
  v: 1,
  c: 6,
  s: 4,
  q: 4,
  t: 2,
  a: 7,
  z: 0,
};

const isArcFlag = (command: string, argIndex: number) =>
  command === "a" && (argIndex % 7 === 3 || argIndex % 7 === 4);

/** Splits path data into commands and numbers; arc flags written together ("011.5") come apart. */
function tokenize(d: string): string[] {
  const out: string[] = [];
  let command = "";
  let argIndex = 0;
  for (const raw of rawTokens(d)) {
    if (isCommand(raw)) {
      command = raw.toLowerCase();
      argIndex = 0;
      out.push(raw);
      continue;
    }
    let rest = raw;
    while (isArcFlag(command, argIndex) && rest.length > 1 && /^[01]/.test(rest)) {
      out.push(rest[0]!);
      rest = rest.slice(1);
      argIndex++;
    }
    out.push(rest);
    argIndex++;
  }
  return out;
}

/** Walks the tokens, keeping the pen position and the last control points for S and T. */
class PathReader {
  readonly subpaths: Subpath[] = [];
  pen: Point = { x: 0, y: 0 };
  relative = false;
  control: Point | undefined;
  quad: Point | undefined;
  private current: Subpath | undefined;
  private index = 0;

  constructor(private readonly tokens: string[]) {}

  hasCommand(): boolean {
    return this.index < this.tokens.length && isCommand(this.tokens[this.index]!);
  }

  nextCommand(): string {
    return this.tokens[this.index++]!;
  }

  /** True when the next `count` tokens are all numbers, so a cut-short command is not read. */
  hasArgs(count: number): boolean {
    if (this.index + count > this.tokens.length) return false;
    return this.tokens.slice(this.index, this.index + count).every((token) => !isCommand(token));
  }

  num(): number {
    return Number(this.tokens[this.index++]);
  }

  /** The next coordinate pair, made absolute. */
  point(): Point {
    const x = this.num();
    const y = this.num();
    return this.relative ? { x: this.pen.x + x, y: this.pen.y + y } : { x, y };
  }

  moveTo(at: Point): void {
    this.pen = at;
    this.current = { start: at, segments: [], closed: false };
    this.subpaths.push(this.current);
  }

  push(segment: Segment): void {
    if (!this.current) this.moveTo(this.pen);
    this.current!.segments.push(segment);
    this.pen = segment.to;
  }

  close(): void {
    if (!this.current) return;
    this.current.closed = true;
    this.pen = this.current.start;
    this.current = undefined;
  }
}

/** Control points a command leaves for a following S or T. */
interface LastControls {
  control?: Point;
  quad?: Point;
}

type Handler = (r: PathReader) => LastControls;

const NONE: LastControls = {};

function line(r: PathReader, to: Point): LastControls {
  r.push({ kind: "line", to });
  return NONE;
}

const HANDLERS: Record<string, Handler> = {
  l: (r) => line(r, r.point()),
  h: (r) => line(r, { x: (r.relative ? r.pen.x : 0) + r.num(), y: r.pen.y }),
  v: (r) => line(r, { x: r.pen.x, y: (r.relative ? r.pen.y : 0) + r.num() }),
  c: (r) => {
    const c1 = r.point();
    const c2 = r.point();
    r.push({ kind: "cubic", c1, c2, to: r.point() });
    return { control: c2 };
  },
  s: (r) => {
    const c1 = r.control ? reflect(r.control, r.pen) : r.pen;
    const c2 = r.point();
    r.push({ kind: "cubic", c1, c2, to: r.point() });
    return { control: c2 };
  },
  q: (r) => {
    const quad = r.point();
    r.push(quadToCubic(r.pen, quad, r.point()));
    return { quad };
  },
  t: (r) => {
    const quad = r.quad ? reflect(r.quad, r.pen) : r.pen;
    r.push(quadToCubic(r.pen, quad, r.point()));
    return { quad };
  },
  a: (r) => {
    const [rx, ry, rotation, large, sweep] = [r.num(), r.num(), r.num(), r.num(), r.num()];
    const to = r.point();
    const arc = { rx, ry, rotation, large: large !== 0, sweep: sweep !== 0 };
    for (const segment of arcToCubics(r.pen, to, arc)) r.push(segment);
    return NONE;
  },
};

/** Reads SVG path data into absolute subpaths of lines and cubic curves (quadratics and arcs converted). */
export function parsePath(d: string): Subpath[] {
  const reader = new PathReader(tokenize(d));
  let command = "";
  while (reader.hasCommand() || (command && reader.hasArgs(1))) {
    if (reader.hasCommand()) command = reader.nextCommand();
    const lower = command.toLowerCase();
    reader.relative = command !== command.toUpperCase();
    if (lower === "z") {
      reader.close();
      reader.control = reader.quad = undefined;
      command = "";
      continue;
    }
    if (!reader.hasArgs(ARITY[lower] ?? Infinity)) break;
    if (lower === "m") {
      reader.moveTo(reader.point());
      command = reader.relative ? "l" : "L";
      reader.control = reader.quad = undefined;
      continue;
    }
    const last = HANDLERS[lower]!(reader);
    reader.control = last.control;
    reader.quad = last.quad;
  }
  return reader.subpaths.filter((s) => s.segments.length > 0);
}

function reflect(p: Point, about: Point): Point {
  return { x: 2 * about.x - p.x, y: 2 * about.y - p.y };
}

function quadToCubic(from: Point, q: Point, to: Point): Segment {
  return {
    kind: "cubic",
    c1: { x: from.x + (2 / 3) * (q.x - from.x), y: from.y + (2 / 3) * (q.y - from.y) },
    c2: { x: to.x + (2 / 3) * (q.x - to.x), y: to.y + (2 / 3) * (q.y - to.y) },
    to,
  };
}
