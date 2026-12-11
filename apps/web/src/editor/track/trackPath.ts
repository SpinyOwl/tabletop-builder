import { findNode, pathSegments, trackSpaces } from "@ttb/core";
import type { GroupNode, Point, Segment, TrackNode } from "@ttb/core";
import type { Setter } from "../inspector/types";

/** The selected track while it is the only selected layer. */
export function selectedTrack(root: GroupNode | undefined, selection: string[]) {
  const node = root && selection.length === 1 ? findNode(root, selection[0]!) : undefined;
  return node?.type === "track" ? node : undefined;
}

/** The ways spaces are laid out, in the order the editor offers them. */
export const TRACK_PATHS = ["edge", "snake", "custom"] as const;

/** Switches the path; a first custom path starts as a curve across the box. */
export function setTrackPath(n: TrackNode, set: Setter, path: TrackNode["path"]): void {
  set("path", path);
  if (path === "custom" && !n.d) set("d", defaultTrackPath(n));
}

/** An edge track fits its spaces to the box, so its count is shown but not set. */
export const countFixed = (n: TrackNode) => n.path === "edge";

/** The number of spaces as the editor shows it. */
export const shownCount = (n: TrackNode) => (countFixed(n) ? trackSpaces(n).length : n.count);

/** A gentle S-curve across the box: where a new custom path starts. */
export function defaultTrackPath({ w, h, size }: Pick<TrackNode, "w" | "h" | "size">): string {
  const a = size / 2;
  const r = (v: number) => Math.round(v * 10) / 10;
  return `M${r(a)} ${r(h - a)} C${r(a)} ${r(a)} ${r(w - a)} ${r(h - a)} ${r(w - a)} ${r(a)}`;
}

/** Which point of a path segment a canvas handle moves. */
export type PointKey = "from" | "c1" | "c2" | "to";

export interface PathHandle {
  seg: number;
  key: PointKey;
  at: Point;
  /** Bézier control point (drawn as a dot on a line) rather than a point the path passes. */
  control: boolean;
}

const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
const r2 = (v: number) => Math.round(v * 100) / 100;
const pt = (p: Point) => `${r2(p.x)} ${r2(p.y)}`;

/** Canvas handles of a custom path: its points and the Bézier controls. */
export function pathHandles(d: string): PathHandle[] {
  const segs = pathSegments(d);
  return segs.flatMap((s, i) => {
    const handles: PathHandle[] = [];
    const joined = i > 0 && same(segs[i - 1]!.to, s.from);
    if (!joined) handles.push({ seg: i, key: "from", at: s.from, control: false });
    if (s.kind === "cubic") {
      handles.push({ seg: i, key: "c1", at: s.c1, control: true });
      handles.push({ seg: i, key: "c2", at: s.c2, control: true });
    }
    handles.push({ seg: i, key: "to", at: s.to, control: false });
    return handles;
  });
}

/** Path data of line and cubic segments, starting a new subpath wherever they break. */
export function segmentsPath(segs: Segment[]): string {
  return segs
    .map((s, i) => {
      const move = i === 0 || !same(segs[i - 1]!.to, s.from) ? `M${pt(s.from)} ` : "";
      const draw = s.kind === "line" ? `L${pt(s.to)}` : `C${pt(s.c1)} ${pt(s.c2)} ${pt(s.to)}`;
      return move + draw;
    })
    .join(" ");
}

/** Moves one point of a path; a point two segments share moves in both. */
export function movePathPoint(d: string, seg: number, key: PointKey, p: Point): string {
  const segs = pathSegments(d);
  const s = segs[seg];
  if (!s || (s.kind === "line" && (key === "c1" || key === "c2"))) return d;
  const old = (s as Record<PointKey, Point>)[key];
  const next = segs[seg + 1];
  const prev = segs[seg - 1];
  if (key === "to" && next && same(next.from, old)) next.from = p;
  if (key === "from" && prev && same(prev.to, old)) prev.to = p;
  (s as Record<PointKey, Point>)[key] = p;
  return segmentsPath(segs);
}

/** Labels with space `index` set to `text`; trailing blanks are dropped. */
export function withSpaceLabel(labels: readonly string[], index: number, text: string): string[] {
  const next = Array.from(
    { length: Math.max(labels.length, index + 1) },
    (_, i) => labels[i] ?? "",
  );
  next[index] = text;
  while (next.length && !next[next.length - 1]) next.pop();
  return next;
}
