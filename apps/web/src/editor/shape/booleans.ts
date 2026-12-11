/** Path operations on SVG path data, done by paper.js, loaded only when first used. */
import type paperCore from "paper/dist/paper-core";

export type BooleanOp = "unite" | "subtract" | "intersect" | "exclude";

type PaperCore = typeof paperCore;

let loading: Promise<PaperCore> | undefined;

/** paper.js with a project to build paths in; the canvas it makes is never shown. */
function loadPaper(): Promise<PaperCore> {
  loading ??= import("paper/dist/paper-core").then((module) => {
    const paper = (module as { default?: PaperCore }).default ?? module;
    new paper.Project(new paper.Size(1, 1));
    return paper;
  });
  return loading;
}

/**
 * Combines closed outlines in order: the first one with each next one by the
 * operation (so «subtract» cuts every later outline out of the first).
 */
export async function combinePaths(op: BooleanOp, paths: readonly string[]): Promise<string> {
  const paper = await loadPaper();
  const items = paths.map((d) => new paper.CompoundPath({ pathData: d, insert: false }));
  const [first, ...rest] = items;
  if (!first) return "";
  const result = rest.reduce<paper.PathItem>(
    (acc, next) => acc[op](next, { insert: false }),
    first,
  );
  return result.pathData;
}
