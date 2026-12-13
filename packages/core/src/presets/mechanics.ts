import { createGroup, createNode } from "../model/factory";
import { parseRichText } from "../model/richtext";
import type { Template } from "../model/template";
import { TextStyleSchema, type Node } from "../model/node";
import { makePart, setJointType, updateJoint } from "../mechanics/edit";
import { addPly, BASE_PLY_NAME, ensureLayered, moveToNewPly } from "../ply/edit";
import { bottomPly, stackLayer } from "../ply/stack";
import { createOutlineLayer, syncOutlineLayers } from "../shape/outlineLayers";

interface Pt {
  x: number;
  y: number;
}

/** Names of the layers a rig adds besides the moving one, in the project's language. */
export interface PresetPlyNames {
  /** The layer every existing element goes onto when the template had none. */
  base: string;
  /** The sheet glued under a moving layer that ended up at the bottom. */
  backing: string;
}

/** How a preset is rigged: the new part's name (also its layer's), and the names of other layers. */
export interface RigOptions {
  name: string;
  plies?: PresetPlyNames | undefined;
}

const DEFAULT_PLY_NAMES: PresetPlyNames = { base: BASE_PLY_NAME, backing: "Backing" };

/** Ready-made layers plus how to rig them once they are on the face. */
export interface MechanicsPreset {
  nodes: Node[];
  rig(template: Template, options: RigOptions): void;
}

const at = (p: Pt) => ({ x: p.x, y: p.y, rotate: 0, scaleX: 1, scaleY: 1 });

const COVER_STYLE = { fill: "#e9e4d8", stroke: "#34588c", strokeWidth: 0.4 };
const PART_STYLE = { fill: "#f7f3ea", stroke: "#34588c", strokeWidth: 0.3 };

/** Text that shows its copy's value in a repeater: {{$item}} or {{$i}}. */
function valueText(name: string, size: number, field: "$i" | "$item") {
  return createNode({
    type: "text",
    name,
    box: { w: size, h: size, fit: "shrink" },
    content: parseRichText(`{{${field}}}`),
    textStyle: TextStyleSchema.parse({
      size: size * 0.7,
      weight: 700,
      fill: "#1b1b1f",
      align: "center",
      valign: "middle",
    }),
  });
}

/** The window: a hole through the layer the cover sits on. */
function windowHole(name: string, pos: Pt, w: number, h: number) {
  return createNode({ type: "hole", name, w, h, radius: 1, transform: at(pos) });
}

/** A plain sheet of the template's outline (with bleed) that carries the back. */
function backingSheet(template: Template, name: string) {
  const sheet = createOutlineLayer(name, template.bleed);
  sheet.style = { fill: "#ffffff" };
  return sheet;
}

/**
 * Moves a part onto its own layer right under the one it was inserted on.
 * When that leaves it at the bottom, a backing layer goes under it, so the
 * card's back is printed on a sheet that doesn't move.
 */
function layerPart(template: Template, nodeId: string, name: string, names: PresetPlyNames) {
  ensureLayered(template, names.base);
  const ply = moveToNewPly(template, [nodeId], { name, side: "below" });
  if (bottomPly(template)?.id !== ply) return;
  const backing = addPly(template, { name: names.backing, next: ply, side: "below" });
  stackLayer(template, backing)?.group.children.push(backingSheet(template, names.backing));
  syncOutlineLayers(template);
}

const DIAL = { cover: 50, disc: 44, ring: 15, digit: 6, window: 9, steps: 12 };

/**
 * A 12-step dial under a cover with a window at the top: the window shows
 * one number of the ring at a time (0…11, or the `items` list).
 */
export function dialPreset(o: Pt): MechanicsPreset {
  const d = DIAL;
  const c = { x: o.x + d.cover / 2, y: o.y + d.cover / 2 };
  const disc = createNode({
    type: "ellipse",
    name: "Disc",
    w: d.disc,
    h: d.disc,
    style: PART_STYLE,
    transform: at({ x: c.x - d.disc / 2, y: c.y - d.disc / 2 }),
  });
  const ringOrigin = d.ring + d.digit / 2;
  const numbers = createNode({
    type: "repeat",
    name: "Numbers",
    layout: "ring",
    count: d.steps,
    radius: d.ring,
    child: valueText("Number", d.digit, "$i"),
    transform: at({ x: c.x - ringOrigin, y: c.y - ringOrigin }),
  });
  const dial = createGroup([disc, numbers], "Dial");
  const hole = windowHole(
    "Window",
    { x: c.x - d.window / 2, y: c.y - d.ring - d.window / 2 },
    d.window,
    d.window,
  );
  const cover = coverRect("Cover", o, d.cover, d.cover);
  return {
    nodes: [dial, hole, cover],
    rig: (template, { name, plies = DEFAULT_PLY_NAMES }) => {
      const part = makePart(template, [dial.id], name);
      updateJoint(template, part, { pivot: c, steps: d.steps });
      layerPart(template, dial.id, name, plies);
    },
  };
}

function coverRect(name: string, o: Pt, w: number, h: number) {
  return createNode({ type: "rect", name, w, h, radius: 2, style: COVER_STYLE, transform: at(o) });
}

const SLIDER = { w: 50, h: 16, cell: 6, steps: 5, slot: 2 };

/** A 6-position strip sliding left under a cover with a one-cell window. */
export function sliderPreset(o: Pt): MechanicsPreset {
  const s = SLIDER;
  const cy = o.y + s.h / 2;
  const stripW = (s.steps + 1) * s.cell + 2 * s.slot;
  const strip = createNode({
    type: "rect",
    name: "Strip",
    w: stripW,
    h: s.cell + 2,
    radius: 1,
    style: PART_STYLE,
    transform: at({ x: o.x + s.slot, y: cy - s.cell / 2 - 1 }),
  });
  const cells = createNode({
    type: "repeat",
    name: "Values",
    layout: "row",
    count: s.steps + 1,
    spacing: 0,
    child: valueText("Value", s.cell, "$i"),
    transform: at({ x: o.x + 2 * s.slot, y: cy - s.cell / 2 }),
  });
  const slider = createGroup([strip, cells], "Slider");
  const hole = windowHole(
    "Window",
    { x: o.x + 2 * s.slot - 0.5, y: cy - s.cell / 2 - 0.5 },
    s.cell + 1,
    s.cell + 1,
  );
  const cover = coverRect("Cover", o, s.w, s.h);
  return {
    nodes: [slider, hole, cover],
    rig: (template, { name, plies = DEFAULT_PLY_NAMES }) => {
      const part = makePart(template, [slider.id], name);
      const travel = s.steps * s.cell;
      // Moving left brings the next cell under the window.
      setJointType(template, part, "slide");
      updateJoint(template, part, { to: { x: -travel, y: 0 }, steps: s.steps });
      layerPart(template, slider.id, name, plies);
    },
  };
}

/** A window: a hole through whatever layer it is inserted on. */
export function windowPreset(o: Pt): MechanicsPreset {
  return { nodes: [windowHole("Window", o, 10, 10)], rig: () => undefined };
}
