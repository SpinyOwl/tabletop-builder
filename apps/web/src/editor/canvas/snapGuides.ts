import type { Box, Handle } from "./geometry";

/** What a moving edge or centre lined up with. */
export type SnapKind = "trim" | "centre" | "safe" | "layer";

export interface SnapTarget {
  at: number;
  kind: SnapKind;
}

export interface AxisTargets {
  x: SnapTarget[];
  y: SnapTarget[];
}

/** A line drawn while snapped: vertical for axis "x", horizontal for "y". */
export interface SnapGuide {
  axis: "x" | "y";
  at: number;
  kind: SnapKind;
}

export interface Snapped {
  box: Box;
  guides: SnapGuide[];
}

interface Sheet {
  width: number;
  height: number;
  safe: number;
}

/** Trim edges, centre lines, the safe area and the edges and centres of other layers. */
export function snapTargets(sheet: Sheet, others: Box[]): AxisTargets {
  const axis = (size: number, spans: [number, number][]): SnapTarget[] => [
    { at: 0, kind: "trim" },
    { at: size, kind: "trim" },
    { at: size / 2, kind: "centre" },
    ...(sheet.safe > 0
      ? [
          { at: sheet.safe, kind: "safe" as const },
          { at: size - sheet.safe, kind: "safe" as const },
        ]
      : []),
    ...spans.flatMap(([start, len]) =>
      [start, start + len / 2, start + len].map((at) => ({ at, kind: "layer" as const })),
    ),
  ];
  return {
    x: axis(
      sheet.width,
      others.map((b) => [b.x, b.w]),
    ),
    y: axis(
      sheet.height,
      others.map((b) => [b.y, b.h]),
    ),
  };
}

interface AxisHit {
  delta: number;
  target: SnapTarget;
}

/** The closest target to any of `lines` within `tolerance`, as the shift that reaches it. */
export function matchAxis(
  lines: number[],
  targets: SnapTarget[],
  tolerance: number,
): AxisHit | undefined {
  let best: AxisHit | undefined;
  for (const line of lines)
    for (const target of targets) {
      const delta = target.at - line;
      if (Math.abs(delta) <= tolerance && (!best || Math.abs(delta) < Math.abs(best.delta)))
        best = { delta, target };
    }
  return best;
}

const guide = (axis: "x" | "y", hit: AxisHit | undefined): SnapGuide[] =>
  hit ? [{ axis, at: hit.target.at, kind: hit.target.kind }] : [];

/** Shifts a moved box so its edges or centre line up with the nearest target. */
export function snapMove(box: Box, targets: AxisTargets, tolerance: number): Snapped {
  const hx = matchAxis([box.x, box.x + box.w / 2, box.x + box.w], targets.x, tolerance);
  const hy = matchAxis([box.y, box.y + box.h / 2, box.y + box.h], targets.y, tolerance);
  return {
    box: { ...box, x: box.x + (hx?.delta ?? 0), y: box.y + (hy?.delta ?? 0) },
    guides: [...guide("x", hx), ...guide("y", hy)],
  };
}

/** Moves only the edges the handle drags so they line up with the nearest target. */
export function snapResize(
  box: Box,
  handle: Handle,
  targets: AxisTargets,
  tolerance: number,
): Snapped {
  const edge = (start: number, size: number, low: boolean, high: boolean, t: SnapTarget[]) => {
    if (!low && !high) return { start, size, hit: undefined };
    const hit = matchAxis([low ? start : start + size], t, tolerance);
    const d = hit?.delta ?? 0;
    return low ? { start: start + d, size: size - d, hit } : { start, size: size + d, hit };
  };
  const x = edge(box.x, box.w, handle.includes("w"), handle.includes("e"), targets.x);
  const y = edge(box.y, box.h, handle.includes("n"), handle.includes("s"), targets.y);
  return {
    box: { x: x.start, y: y.start, w: x.size, h: y.size },
    guides: [...guide("x", x.hit), ...guide("y", y.hit)],
  };
}
