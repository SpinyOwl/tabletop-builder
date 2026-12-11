import type { CustomShape } from "../model/shape";
import { filletSubpath } from "./fillet";
import { expandContour } from "./mirror";
import { loopToSubpath, subpathsToPathData } from "./segments";

/** SVG path data of a custom shape in a trim box: mirror copies added, corners rounded. */
export function customShapePath(
  shape: CustomShape,
  box: { width: number; height: number },
): string {
  const subpaths = shape.contours.map((contour) => {
    const points = expandContour(contour, shape.mirror, box);
    const loop = loopToSubpath(points);
    return filletSubpath(
      loop,
      points.map((p) => (p.type === "corner" ? p.radius : 0)),
    );
  });
  return subpathsToPathData(subpaths);
}
