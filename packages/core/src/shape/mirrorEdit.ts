import type { CustomShape, Mirror, ShapePoint } from "../model/shape";
import { expandContour } from "./mirror";

interface Box {
  width: number;
  height: number;
}

const ON_AXIS_MM = 1e-3;
/** Far enough past any outline that the kept region covers it whole. */
const FAR_MM = 1e5;

const copyPoint = (p: ShapePoint): ShapePoint => ({
  ...p,
  ...(p.in && { in: { ...p.in } }),
  ...(p.out && { out: { ...p.out } }),
});

/** The same shape with its mirror copies written out as points and no mirror left. */
export function unmirrorShape(shape: CustomShape, box: Box): CustomShape {
  return {
    kind: "custom",
    mirror: "none",
    contours: shape.contours.map((c) => ({
      points: expandContour(c, shape.mirror, box).map(copyPoint),
    })),
  };
}

/** The region a mirror keeps: left of the vertical axis, above the horizontal one, or both. */
export function mirrorKeptRegion(mirror: Exclude<Mirror, "none">, box: Box): string {
  const right = mirror === "y" ? FAR_MM : box.width / 2;
  const bottom = mirror === "x" ? FAR_MM : box.height / 2;
  return `M${-FAR_MM} ${-FAR_MM}H${right}V${bottom}H${-FAR_MM}Z`;
}

function axisTest(mirror: Exclude<Mirror, "none">, box: Box) {
  const onX = (p: ShapePoint) => mirror !== "y" && Math.abs(p.x - box.width / 2) < ON_AXIS_MM;
  const onY = (p: ShapePoint) => mirror !== "x" && Math.abs(p.y - box.height / 2) < ON_AXIS_MM;
  return (p: ShapePoint) => onX(p) || onY(p);
}

/**
 * Turns a closed loop already cut to the kept region into the open chain a
 * mirror draws from: the straight run along the axes is dropped, so the chain
 * runs from one axis to the other. Undefined when the loop never reaches an axis.
 */
export function chainFromKeptLoop(
  loop: readonly ShapePoint[],
  mirror: Exclude<Mirror, "none">,
  box: Box,
): ShapePoint[] | undefined {
  const onAxis = axisTest(mirror, box);
  const n = loop.length;
  // The last point of the axis run, walking forward: the chain starts there.
  const start = loop.findIndex((p, i) => onAxis(p) && !onAxis(loop[(i + 1) % n]!));
  if (start < 0) return undefined;
  const chain: ShapePoint[] = [];
  for (let k = 0; k < n; k++) {
    const p = loop[(start + k) % n]!;
    chain.push(p);
    if (k > 0 && onAxis(p)) break;
  }
  if (chain.length < 2 || !onAxis(chain.at(-1)!)) return undefined;
  // The ends' handles along the dropped axis run go with it.
  const first = { ...chain[0]!, type: "corner" as const };
  const last = { ...chain.at(-1)!, type: "corner" as const };
  delete first.in;
  delete last.out;
  return [first, ...chain.slice(1, -1), last];
}
