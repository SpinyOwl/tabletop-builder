import type { Shape } from "./model/template";
import { offsetPath } from "./path/offset";
import { customShapePath } from "./shape/customPath";

/** What an outline needs: the trim size, corner radius and shape (rectangle if absent). */
export interface OutlineSpec {
  width: number;
  height: number;
  radius: number;
  shape?: Shape | undefined;
}

const COS30 = Math.cos(Math.PI / 6);
const round = (v: number) => String(Math.round(v * 1000) / 1000);

function polygon(points: readonly (readonly [number, number])[]): string {
  return `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}Z`;
}

/** Rounded rectangle; the radius is clamped to half the shorter side. */
function rectPath(x: number, y: number, w: number, h: number, r: number): string {
  const k = Math.max(0, Math.min(r, w / 2, h / 2));
  if (k === 0)
    return polygon([
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ]);
  const arc = (ex: number, ey: number) =>
    `A${round(k)} ${round(k)} 0 0 1 ${round(ex)} ${round(ey)}`;
  return (
    `M${round(x + k)} ${round(y)}H${round(x + w - k)}${arc(x + w, y + k)}` +
    `V${round(y + h - k)}${arc(x + w - k, y + h)}H${round(x + k)}${arc(x, y + h - k)}` +
    `V${round(y + k)}${arc(x + k, y)}Z`
  );
}

function ellipsePath(x: number, y: number, w: number, h: number): string {
  const rx = round(w / 2);
  const ry = round(h / 2);
  const cy = round(y + h / 2);
  return `M${round(x)} ${cy}A${rx} ${ry} 0 1 0 ${round(x + w)} ${cy}A${rx} ${ry} 0 1 0 ${round(x)} ${cy}Z`;
}

/**
 * Hexagon inscribed in the box. Pointy: flat sides left and right, vertices at
 * the middle of the top and bottom edges; flat is the same turned 90°.
 */
function hexPath(x: number, y: number, w: number, h: number, flat: boolean): string {
  if (flat) {
    return polygon([
      [x, y + h / 2],
      [x + w / 4, y],
      [x + (3 * w) / 4, y],
      [x + w, y + h / 2],
      [x + (3 * w) / 4, y + h],
      [x + w / 4, y + h],
    ]);
  }
  return polygon([
    [x + w / 2, y],
    [x + w, y + h / 4],
    [x + w, y + (3 * h) / 4],
    [x + w / 2, y + h],
    [x, y + (3 * h) / 4],
    [x, y + h / 4],
  ]);
}

/**
 * The cut outline as an SVG path in trim coordinates (origin at the trim corner),
 * grown outwards by `offset` mm (the bleed) or shrunk by a negative one (the
 * safe area). Empty when a shrunk outline vanishes.
 */
export function outlinePath(spec: OutlineSpec, offset = 0): string {
  const { width: w, height: h, radius, shape = { kind: "rect" } } = spec;
  if (shape.kind === "custom") return offsetPath(customShapePath(shape, spec), offset);
  if (Math.min(w, h) + 2 * offset <= 0) return "";
  switch (shape.kind) {
    case "rect":
      return rectPath(
        -offset,
        -offset,
        w + 2 * offset,
        h + 2 * offset,
        radius > 0 ? radius + offset : 0,
      );
    case "ellipse":
      return ellipsePath(-offset, -offset, w + 2 * offset, h + 2 * offset);
    case "hex": {
      // Straight sides move by `offset`; the two pointed ends by offset / cos 30°.
      const flat = shape.orientation === "flat";
      const ox = flat ? offset / COS30 : offset;
      const oy = flat ? offset : offset / COS30;
      // The pointed ends move faster than the sides, so they can cross first.
      if (Math.min(w + 2 * ox, h + 2 * oy) <= 0) return "";
      return hexPath(-ox, -oy, w + 2 * ox, h + 2 * oy, flat);
    }
  }
}

/** True when the outline is a plain rectangle (rounded corners included). */
export function isRectShape(shape: Shape | undefined): boolean {
  return !shape || shape.kind === "rect";
}
