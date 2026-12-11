import type { Point, Segment } from "./types";

/** Radii, x-axis rotation (degrees) and flags of an SVG elliptical arc. */
export interface ArcParams {
  rx: number;
  ry: number;
  rotation: number;
  large: boolean;
  sweep: boolean;
}

/** Angle from vector u to vector v, signed. */
function angleBetween(ux: number, uy: number, vx: number, vy: number): number {
  const dot = ux * vx + uy * vy;
  const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
  const angle = Math.acos(Math.max(-1, Math.min(1, dot / len)));
  return ux * vy - uy * vx < 0 ? -angle : angle;
}

interface ArcCentre {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  start: number;
  sweep: number;
}

/** Endpoint to centre parameterisation (SVG 1.1 implementation notes, F.6.5–F.6.6). */
function arcCentre(from: Point, to: Point, arc: ArcParams, cos: number, sin: number): ArcCentre {
  const dx = (from.x - to.x) / 2;
  const dy = (from.y - to.y) / 2;
  const x1 = cos * dx + sin * dy;
  const y1 = -sin * dx + cos * dy;
  let rx = Math.abs(arc.rx);
  let ry = Math.abs(arc.ry);
  const scale = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (scale > 1) {
    rx *= Math.sqrt(scale);
    ry *= Math.sqrt(scale);
  }
  const numerator = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const denominator = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  const sign = arc.large === arc.sweep ? -1 : 1;
  const k = sign * Math.sqrt(Math.max(0, numerator / denominator));
  const cxp = (k * rx * y1) / ry;
  const cyp = (-k * ry * x1) / rx;
  const ux = (x1 - cxp) / rx;
  const uy = (y1 - cyp) / ry;
  let sweep = angleBetween(ux, uy, (-x1 - cxp) / rx, (-y1 - cyp) / ry);
  if (!arc.sweep && sweep > 0) sweep -= 2 * Math.PI;
  if (arc.sweep && sweep < 0) sweep += 2 * Math.PI;
  return {
    cx: cos * cxp - sin * cyp + (from.x + to.x) / 2,
    cy: sin * cxp + cos * cyp + (from.y + to.y) / 2,
    rx,
    ry,
    start: angleBetween(1, 0, ux, uy),
    sweep,
  };
}

/** An SVG arc as cubic curves of at most 90° each; a degenerate arc becomes a line. */
export function arcToCubics(from: Point, to: Point, arc: ArcParams): Segment[] {
  if (arc.rx === 0 || arc.ry === 0) return [{ kind: "line", to }];
  if (from.x === to.x && from.y === to.y) return [];
  const phi = (arc.rotation * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const c = arcCentre(from, to, arc, cos, sin);
  const count = Math.max(1, Math.ceil(Math.abs(c.sweep) / (Math.PI / 2) - 1e-9));
  const step = c.sweep / count;
  const t = (4 / 3) * Math.tan(step / 4);
  const at = (angle: number, dx = 0, dy = 0): Point => {
    const x = c.rx * (Math.cos(angle) + dx);
    const y = c.ry * (Math.sin(angle) + dy);
    return { x: c.cx + cos * x - sin * y, y: c.cy + sin * x + cos * y };
  };
  const segments: Segment[] = [];
  for (let i = 0; i < count; i++) {
    const a0 = c.start + i * step;
    const a1 = a0 + step;
    segments.push({
      kind: "cubic",
      c1: at(a0, -t * Math.sin(a0), t * Math.cos(a0)),
      c2: at(a1, t * Math.sin(a1), -t * Math.cos(a1)),
      to: i === count - 1 ? to : at(a1),
    });
  }
  return segments;
}
