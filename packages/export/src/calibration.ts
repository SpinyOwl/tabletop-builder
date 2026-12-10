import type { PrintProfile, Size } from "@ttb/core";
import { h, num, type SvgEl } from "@ttb/render-svg";
import { backSheet } from "./duplex";
import { orientedPaper, type Sheet } from "./imposition";

type CalibrationSettings = Pick<PrintProfile, "paper" | "orientation" | "duplex">;

/** Distance of the corner targets from the paper edges, mm. */
const INSET = 30;
/** Ruler half-length and tick step, mm. */
const RANGE = 5;
const STEP = 0.5;
/** Rulers sit this far from the target: the front lines cross them, they miss each other. */
const RULER_GAP = 7;
const HAIR = 0.1;

const line = (x1: number, y1: number, x2: number, y2: number, width = HAIR) =>
  h("line", { x1, y1, x2, y2, stroke: "#000", "stroke-width": width });

/** Front target: a cross whose arms run across the back's rulers. */
function cross(x: number, y: number): SvgEl {
  const arm = RANGE + RULER_GAP + 3;
  return h("g", {}, line(x - arm, y, x + arm, y), line(x, y - arm, x, y + arm));
}

function label(value: number, x: number, y: number): SvgEl {
  const attrs = { x, y, "font-size": 1.6, "font-family": "Helvetica", "text-anchor": "middle" };
  return h("text", attrs, String(value));
}

/** Back ruler along one axis: 0 where the target should land, labels in mm. */
function ruler(x: number, y: number, axis: "x" | "y"): SvgEl {
  const parts: SvgEl[] = [];
  for (let k = -RANGE / STEP; k <= RANGE / STEP; k++) {
    const d = k * STEP;
    const len = Number.isInteger(d) ? 1.5 : 0.8;
    if (axis === "x") {
      const tx = x + d;
      const ty = y + RULER_GAP;
      parts.push(line(tx, ty, tx, ty + len));
      if (d % 2 === 0) parts.push(label(d, tx, ty + len + 1.8));
    } else {
      const tx = x + RULER_GAP;
      const ty = y + d;
      parts.push(line(tx, ty, tx + len, ty));
      if (d % 2 === 0) parts.push(label(d, tx + len + 2, ty + 0.6));
    }
  }
  return h("g", {}, ...parts);
}

function page(paper: Size, ...content: SvgEl[]): SvgEl {
  return h(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      width: `${num(paper.width)}mm`,
      height: `${num(paper.height)}mm`,
      viewBox: `0 0 ${num(paper.width)} ${num(paper.height)}`,
    },
    h("rect", { x: 0, y: 0, width: paper.width, height: paper.height, fill: "#fff" }),
    ...content,
  );
}

export interface CalibrationSheet {
  paper: Size;
  front: SvgEl;
  back: SvgEl;
}

/**
 * Two-sided test page. The front has crosses at the centre and near the
 * corners; the back has rulers where those crosses should land, placed
 * with the profile's flip and current offset. Held against the light, the
 * ruler value under each front line is what to add to the offset.
 */
export function calibrationSheet(settings: CalibrationSettings): CalibrationSheet {
  const paper = orientedPaper(settings);
  const { width, height } = paper;
  const points = [
    [width / 2, height / 2],
    [INSET, INSET],
    [width - INSET, INSET],
    [INSET, height - INSET],
    [width - INSET, height - INSET],
  ] as const;
  const front: Sheet = {
    paper,
    trim: { width: 0, height: 0 },
    bleed: 0,
    columns: points.length,
    rows: 1,
    placements: points.map(([x, y], item) => ({ item, column: item, row: 0, x, y })),
  };
  const back = backSheet(front, settings.duplex);
  return {
    paper,
    front: page(paper, ...front.placements.map((p) => cross(p.x, p.y))),
    back: page(
      paper,
      ...back.placements.flatMap((p) => [ruler(p.x, p.y, "x"), ruler(p.x, p.y, "y")]),
    ),
  };
}
