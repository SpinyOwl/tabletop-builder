import type { Component, Shape } from "../model/component";
import type { Project } from "../model/project";
import { walk } from "../model/tree";
import { findComponent, resolveComponent } from "./variants";

/** Which side of which component is drawn on the back of a card. */
export interface BackFace {
  component: Component;
  side: "face" | "back";
}

/**
 * A component's back: the face of its shared back when that exists, else
 * its own back side, else none.
 */
export function cardBack(project: Project, card: Component): BackFace | undefined {
  const shared = card.sharedBack && findComponent(project, card.sharedBack);
  if (shared) return { component: resolveComponent(project, shared), side: "face" };
  return card.back ? { component: card, side: "back" } : undefined;
}

/**
 * Why a component cannot be another's shared back: it is that component or
 * one of its variants, a different piece altogether (far off in size), of
 * another size or outline, or has moving parts (a back is one printed
 * sheet). Only the back's face is drawn, so its own back does not matter.
 */
export type BackMismatch = "self" | "unrelated" | "size" | "shape" | "parts";

/** Sizes closer than this (mm) count as equal: rounding in unit conversions. */
const SIZE_TOLERANCE = 0.05;

const near = (a: number, b: number) => Math.abs(a - b) <= SIZE_TOLERANCE;

/** Pieces whose areas differ more than twice are different things, not a near miss. */
const UNRELATED_AREA_RATIO = 2;

function farInSize(a: Component, b: Component): boolean {
  const areaA = a.width * a.height;
  const areaB = b.width * b.height;
  return Math.max(areaA, areaB) / Math.min(areaA, areaB) > UNRELATED_AREA_RATIO;
}

function sameShape(a: Shape, b: Shape): boolean {
  if (a.kind === "hex" && b.kind === "hex") return a.orientation === b.orientation;
  if (a.kind === "path" && b.kind === "path") return a.d === b.d;
  return a.kind === b.kind;
}

/** The ids of the component and of every component it extends. */
function lineage(project: Project, component: Component): Set<string> {
  const ids = new Set<string>();
  for (let c: Component | undefined = component; c && !ids.has(c.id);) {
    ids.add(c.id);
    c = c.extends ? findComponent(project, c.extends) : undefined;
  }
  return ids;
}

/** What keeps `back` from being drawn behind `component`, if anything. */
export function backMismatch(
  project: Project,
  component: Component,
  back: Component,
): BackMismatch | undefined {
  const own = lineage(project, component);
  if ([...lineage(project, back)].some((id) => own.has(id))) return "self";
  const face = resolveComponent(project, component);
  const drawn = resolveComponent(project, back);
  if (farInSize(drawn, face)) return "unrelated";
  if (!near(drawn.width, face.width) || !near(drawn.height, face.height)) return "size";
  if (!sameShape(drawn.shape, face.shape)) return "shape";
  if (drawn.parts.length > 0 || drawn.joints.length > 0) return "parts";
  return undefined;
}

/** The chosen shared back when it does not fit the component. */
export function sharedBackMismatch(
  project: Project,
  component: Component,
): BackMismatch | undefined {
  const back = component.sharedBack && findComponent(project, component.sharedBack);
  return back ? backMismatch(project, component, back) : undefined;
}

/** Group of the back picker: backs, faces of decks, or listed but not selectable. */
export type BackGroup = "backs" | "faces" | "unfit";

export interface BackCandidate {
  component: Component;
  group: BackGroup;
  mismatch?: BackMismatch;
}

/** Mismatches the picker leaves out: such a component is never a back. */
const HIDDEN: ReadonlySet<BackMismatch> = new Set(["self", "unrelated"]);

/** Deck templates and every variant of them: the faces of the project's cards. */
function deckFaces(project: Project): Set<string> {
  const templates = new Set(project.decks.map((d) => d.template));
  const faces = new Set<string>();
  for (const c of project.components) {
    if ([...lineage(project, c)].some((id) => templates.has(id))) faces.add(c.id);
  }
  return faces;
}

const GROUP_ORDER: readonly BackGroup[] = ["backs", "faces", "unfit"];

/**
 * Components the back picker offers for `component`, grouped: ones that fit
 * and are not a deck's face, faces of other decks that fit, then near
 * misses that do not fit, with the reason.
 */
export function backCandidates(project: Project, component: Component): BackCandidate[] {
  const faces = deckFaces(project);
  const listed = project.components.flatMap((c): BackCandidate[] => {
    const mismatch = backMismatch(project, component, c);
    if (mismatch) return HIDDEN.has(mismatch) ? [] : [{ component: c, group: "unfit", mismatch }];
    return [{ component: c, group: faces.has(c.id) ? "faces" : "backs" }];
  });
  return GROUP_ORDER.flatMap((g) => listed.filter((c) => c.group === g));
}

/**
 * A folding layout (fold lines on the face, e.g. a standee) has both of its
 * sides on one printed sheet, so it takes no back.
 */
export function isFoldingLayout(component: Component): boolean {
  let folds = false;
  walk(component.face, (n) => {
    if (n.type === "dieline" && n.kind === "fold") folds = true;
  });
  return folds;
}
