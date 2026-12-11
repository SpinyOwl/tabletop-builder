import type { CustomShape } from "../model/shape";
import type { Node } from "../model/node";
import { nodePivot } from "../geometry";
import type { Point } from "../path/types";
import { customShapeBounds, pathToCustomShape, transformShape } from "./convert";
import { primitiveContour } from "./primitives";

/** Node types whose outline can become a template's shape. */
export const FIGURE_TYPES = ["rect", "ellipse", "path"] as const;

/** True when a node is a figure that can give its outline to the template. */
export function isFigure(node: Node): boolean {
  return (FIGURE_TYPES as readonly string[]).includes(node.type);
}

/** A figure's outline in its own coordinates (before its transform). */
function localShape(node: Node): CustomShape | undefined {
  const shape = (contours: CustomShape["contours"]): CustomShape => ({
    kind: "custom",
    mirror: "none",
    contours,
  });
  const box = (w: number, h: number) => ({ x: 0, y: 0, width: w, height: h });
  switch (node.type) {
    case "rect": {
      const contour = primitiveContour("rect", box(node.w, node.h));
      const radius = node.style.radius ?? 0;
      for (const p of contour.points) p.radius = radius;
      return shape([contour]);
    }
    case "ellipse":
      return shape([primitiveContour("ellipse", box(node.w, node.h))]);
    case "path":
      return pathToCustomShape(node.d);
    default:
      return undefined;
  }
}

/** The node's transform as a point map: translate, then rotate and scale about its centre. */
function nodeTransform(node: Node): (p: Point) => Point {
  const t = node.transform;
  const pivot = nodePivot(node);
  const rad = (t.rotate * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return (p) => {
    const x = (p.x - pivot.x) * t.scaleX;
    const y = (p.y - pivot.y) * t.scaleY;
    return { x: pivot.x + x * cos - y * sin + t.x, y: pivot.y + x * sin + y * cos + t.y };
  };
}

/**
 * A figure's outline in template coordinates. `ancestors` are the groups it
 * sits in, outermost first, so their transforms apply too.
 */
export function figureShape(node: Node, ancestors: readonly Node[] = []): CustomShape | undefined {
  const local = localShape(node);
  if (!local) return undefined;
  const scale = Math.sqrt(Math.abs(node.transform.scaleX * node.transform.scaleY));
  return [node, ...[...ancestors].reverse()].reduce(
    (shape, n, i) => transformShape(shape, nodeTransform(n), i === 0 ? scale : 1),
    local,
  );
}

/**
 * Scales an imported outline to fit inside a box (keeping its proportions) and
 * moves it to the box's corner.
 */
export function fitShapeInto(
  shape: CustomShape,
  box: { width: number; height: number },
): CustomShape {
  const b = customShapeBounds(shape, box);
  if (!(b.width > 0 && b.height > 0)) return shape;
  const k = Math.min(box.width / b.width, box.height / b.height);
  return transformShape(shape, (p) => ({ x: (p.x - b.x) * k, y: (p.y - b.y) * k }), k);
}
