import type { TrackNode } from "@ttb/core";

/** A gentle S-curve across the box: where a new custom path starts. */
export function defaultTrackPath({ w, h, size }: Pick<TrackNode, "w" | "h" | "size">): string {
  const a = size / 2;
  const r = (v: number) => Math.round(v * 10) / 10;
  return `M${r(a)} ${r(h - a)} C${r(a)} ${r(a)} ${r(w - a)} ${r(h - a)} ${r(w - a)} ${r(a)}`;
}
