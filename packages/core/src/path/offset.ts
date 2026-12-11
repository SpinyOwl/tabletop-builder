import { EndType, FillRule, JoinType, inflatePathsD, unionD, type PathsD } from "clipper2-ts";
import { flattenSubpath, FLATTEN_TOLERANCE_MM } from "./flatten";
import { parsePath } from "./parse";
import type { Point } from "./types";

/** How far a sharp corner of the bleed may reach, in multiples of the bleed. */
const MITER_LIMIT = 2;
const DECIMALS = 3;
const CACHE_SIZE = 64;
/** Coordinates beyond this (in mm) overflow Clipper's integer grid at DECIMALS places. */
const MAX_COORDINATE_MM = 1e9;
const cache = new Map<string, string>();

const round = (v: number) => String(Math.round(v * 10 ** DECIMALS) / 10 ** DECIMALS);

function toPathData(polygons: PathsD): string {
  return polygons
    .filter((points) => points.length > 2)
    .map((points) => `M${points.map((p) => `${round(p.x)} ${round(p.y)}`).join("L")}Z`)
    .join("");
}

/** Closed polygons of the path's subpaths (open ones are closed by a straight line). */
export function pathPolygons(d: string): Point[][] {
  return parsePath(d).map((subpath) => flattenSubpath(subpath));
}

const isDrawable = (polygons: Point[][]) =>
  polygons.every((points) =>
    points.every((p) => Math.abs(p.x) < MAX_COORDINATE_MM && Math.abs(p.y) < MAX_COORDINATE_MM),
  );

function computeOffset(d: string, offset: number): string {
  const polygons = pathPolygons(d);
  if (!isDrawable(polygons)) return "";
  // Bleed keeps sharp corners so art reaches into them; a shrunk safe area rounds the inner (concave) ones.
  const join = offset > 0 ? JoinType.Miter : JoinType.Round;
  // Merge subpaths as the outline is filled (nonzero) first, so a subpath drawn inside another doesn't offset on its own.
  const filled = unionD(polygons, FillRule.NonZero, DECIMALS);
  const grown = inflatePathsD(
    filled,
    offset,
    join,
    EndType.Polygon,
    MITER_LIMIT,
    DECIMALS,
    FLATTEN_TOLERANCE_MM,
  );
  return toPathData(grown);
}

/**
 * The outline of path data grown outwards by `offset` mm (shrunk when negative),
 * as polygons. Empty when the shrunk outline vanishes.
 */
export function offsetPath(d: string, offset: number): string {
  if (offset === 0) return d;
  const key = `${offset}|${d}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const result = computeOffset(d, offset);
  if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value!);
  cache.set(key, result);
  return result;
}
