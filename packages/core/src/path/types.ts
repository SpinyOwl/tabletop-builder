export interface Point {
  x: number;
  y: number;
}

/** A straight line or a cubic Bézier curve ending at `to`. */
export type Segment =
  { kind: "line"; to: Point } | { kind: "cubic"; c1: Point; c2: Point; to: Point };

/** One subpath in absolute coordinates: a start point and the segments that follow it. */
export interface Subpath {
  start: Point;
  segments: Segment[];
  closed: boolean;
}
