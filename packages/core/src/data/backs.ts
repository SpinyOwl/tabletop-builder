import type { Template } from "../model/template";
import type { Shape } from "../model/shape";
import type { Project } from "../model/project";
import { walk } from "../model/tree";
import { findTemplate, resolveTemplate } from "./variants";

/** Which side of which template is drawn on the back of a card. */
export interface BackFace {
  template: Template;
  side: "face" | "back";
}

/**
 * A template's back: the face of its shared back when that exists, else
 * its own back side, else none.
 */
export function cardBack(project: Project, card: Template): BackFace | undefined {
  const shared = card.sharedBack && findTemplate(project, card.sharedBack);
  if (shared) return { template: resolveTemplate(project, shared), side: "face" };
  return card.back ? { template: card, side: "back" } : undefined;
}

/**
 * Why a template cannot be another's shared back: it is that template or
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

function farInSize(a: Template, b: Template): boolean {
  const areaA = a.width * a.height;
  const areaB = b.width * b.height;
  return Math.max(areaA, areaB) / Math.min(areaA, areaB) > UNRELATED_AREA_RATIO;
}

function sameShape(a: Shape, b: Shape): boolean {
  if (a.kind === "hex" && b.kind === "hex") return a.orientation === b.orientation;
  if (a.kind === "custom" && b.kind === "custom") return JSON.stringify(a) === JSON.stringify(b);
  return a.kind === b.kind;
}

/** The ids of the template and of every template it extends. */
function lineage(project: Project, template: Template): Set<string> {
  const ids = new Set<string>();
  for (let c: Template | undefined = template; c && !ids.has(c.id);) {
    ids.add(c.id);
    c = c.extends ? findTemplate(project, c.extends) : undefined;
  }
  return ids;
}

/** What keeps `back` from being drawn behind `template`, if anything. */
export function backMismatch(
  project: Project,
  template: Template,
  back: Template,
): BackMismatch | undefined {
  const own = lineage(project, template);
  if ([...lineage(project, back)].some((id) => own.has(id))) return "self";
  const face = resolveTemplate(project, template);
  const drawn = resolveTemplate(project, back);
  if (farInSize(drawn, face)) return "unrelated";
  if (!near(drawn.width, face.width) || !near(drawn.height, face.height)) return "size";
  if (!sameShape(drawn.shape, face.shape)) return "shape";
  if (drawn.parts.length > 0 || drawn.joints.length > 0) return "parts";
  return undefined;
}

/** The chosen shared back when it does not fit the template. */
export function sharedBackMismatch(project: Project, template: Template): BackMismatch | undefined {
  const back = template.sharedBack && findTemplate(project, template.sharedBack);
  return back ? backMismatch(project, template, back) : undefined;
}

/** Group of the back picker: backs, faces of decks, or listed but not selectable. */
export type BackGroup = "backs" | "faces" | "unfit";

export interface BackCandidate {
  template: Template;
  group: BackGroup;
  mismatch?: BackMismatch;
}

/** Mismatches the picker leaves out: such a template is never a back. */
const HIDDEN: ReadonlySet<BackMismatch> = new Set(["self", "unrelated"]);

/** Deck templates and every variant of them: the faces of the project's cards. */
function deckFaces(project: Project): Set<string> {
  const templates = new Set(project.decks.map((d) => d.template));
  const faces = new Set<string>();
  for (const c of project.templates) {
    if ([...lineage(project, c)].some((id) => templates.has(id))) faces.add(c.id);
  }
  return faces;
}

const GROUP_ORDER: readonly BackGroup[] = ["backs", "faces", "unfit"];

/**
 * Templates the back picker offers for `template`, grouped: ones that fit
 * and are not a deck's face, faces of other decks that fit, then near
 * misses that do not fit, with the reason.
 */
export function backCandidates(project: Project, template: Template): BackCandidate[] {
  const faces = deckFaces(project);
  const listed = project.templates.flatMap((c): BackCandidate[] => {
    const mismatch = backMismatch(project, template, c);
    if (mismatch) return HIDDEN.has(mismatch) ? [] : [{ template: c, group: "unfit", mismatch }];
    return [{ template: c, group: faces.has(c.id) ? "faces" : "backs" }];
  });
  return GROUP_ORDER.flatMap((g) => listed.filter((c) => c.group === g));
}

/**
 * A folding layout (fold lines on the face, e.g. a standee) has both of its
 * sides on one printed sheet, so it takes no back.
 */
export function isFoldingLayout(template: Template): boolean {
  let folds = false;
  walk(template.face, (n) => {
    if (n.type === "dieline" && n.kind === "fold") folds = true;
  });
  return folds;
}
