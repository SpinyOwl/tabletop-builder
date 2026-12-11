import type { TrackNode } from "../model/node";
import { pointsAlong, type PathPoint } from "./path";

/** One space of a track in the node's own mm: where pieces go and what it shows. */
export interface TrackSpace extends PathPoint {
  index: number;
  label: string;
  highlight: boolean;
}

type Layout = Pick<TrackNode, "path" | "d" | "count" | "size" | "w" | "h">;
type Numbering = Pick<TrackNode, "start" | "step" | "highlightEvery" | "labels">;

/** Even steps from the first to the last centre along one side. */
const stride = (length: number, size: number, n: number) => (n > 1 ? (length - size) / (n - 1) : 0);

/** Spaces fitted around the box, clockwise from the top-left corner. */
function edgeCentres(t: Layout): PathPoint[] {
  const cols = Math.max(2, Math.floor(t.w / t.size));
  const rows = Math.max(2, Math.floor(t.h / t.size));
  const half = t.size / 2;
  const x = (i: number) => half + i * stride(t.w, t.size, cols);
  const y = (j: number) => half + j * stride(t.h, t.size, rows);
  const pts: PathPoint[] = [];
  for (let i = 0; i < cols; i++) pts.push({ x: x(i), y: half, angle: 0 });
  for (let j = 1; j < rows; j++) pts.push({ x: t.w - half, y: y(j), angle: 90 });
  for (let i = cols - 2; i >= 0; i--) pts.push({ x: x(i), y: t.h - half, angle: 180 });
  for (let j = rows - 2; j > 0; j--) pts.push({ x: half, y: y(j), angle: 270 });
  return pts;
}

/** Rows filled left to right, then right to left; numbers stay upright. */
function snakeCentres(t: Layout): PathPoint[] {
  const cols = Math.max(1, Math.floor(t.w / t.size));
  const rows = Math.ceil(t.count / cols);
  const dx = stride(t.w, t.size, cols);
  const dy = stride(t.h, t.size, rows);
  return Array.from({ length: t.count }, (_, k) => {
    const row = Math.floor(k / cols);
    const col = row % 2 ? cols - 1 - (k % cols) : k % cols;
    return { x: t.size / 2 + col * dx, y: t.size / 2 + row * dy, angle: 0 };
  });
}

/** Centres and directions of a track's spaces, before numbering. */
export function trackCentres(t: Layout): PathPoint[] {
  if (t.path === "edge") return edgeCentres(t);
  if (t.path === "snake") return snakeCentres(t);
  return pointsAlong(t.d, t.count);
}

/** Text of space `i`: its own label, else start + i × step. */
export function spaceLabel(t: Numbering, i: number): string {
  return t.labels[i] || String(+(t.start + i * t.step).toFixed(6));
}

/**
 * Every space of a track node with its number: what the renderer draws and
 * the snap points pieces use in Play and the sandbox.
 */
export function trackSpaces(t: Layout & Numbering): TrackSpace[] {
  return trackCentres(t).map((p, index) => ({
    ...p,
    index,
    label: spaceLabel(t, index),
    highlight: t.highlightEvery > 0 && index % t.highlightEvery === 0,
  }));
}
