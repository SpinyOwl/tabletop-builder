import { findNode } from "../model/tree";
import { createGroup, createNode } from "../model/factory";
import { parseRichText } from "../model/richtext";
import type { Component } from "../model/component";
import { TextStyleSchema, type Node } from "../model/node";
import { makePart, setJointType, updateJoint } from "../mechanics/edit";

interface Pt {
  x: number;
  y: number;
}

/** How a preset is rigged: the new part's name, and the layer it was inserted above. */
export interface RigOptions {
  name: string;
  target?: string | undefined;
}

/** Ready-made layers plus how to rig them once they are on the face. */
export interface MechanicsPreset {
  nodes: Node[];
  rig(component: Component, options: RigOptions): void;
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

/** A see-through hole: a rect the cover is cut by ("subtract" mask). */
function windowRect(name: string, pos: Pt, w: number, h: number) {
  return createNode({
    type: "rect",
    name,
    w,
    h,
    radius: 1,
    style: { fill: "#000" },
    transform: at(pos),
  });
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
  const hole = windowRect(
    "Window",
    { x: c.x - d.window / 2, y: c.y - d.ring - d.window / 2 },
    d.window,
    d.window,
  );
  const cover = coverRect("Cover", o, d.cover, d.cover, hole.id);
  return {
    nodes: [dial, hole, cover],
    rig: (component, { name }) => {
      const part = makePart(component, [dial.id], name);
      updateJoint(component, part, { pivot: c, steps: d.steps });
    },
  };
}

function coverRect(name: string, o: Pt, w: number, h: number, hole: string) {
  return createNode({
    type: "rect",
    name,
    w,
    h,
    radius: 2,
    style: COVER_STYLE,
    mask: hole,
    maskMode: "subtract",
    transform: at(o),
  });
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
  const hole = windowRect(
    "Window",
    { x: o.x + 2 * s.slot - 0.5, y: cy - s.cell / 2 - 0.5 },
    s.cell + 1,
    s.cell + 1,
  );
  const cover = coverRect("Cover", o, s.w, s.h, hole.id);
  return {
    nodes: [slider, hole, cover],
    rig: (component, { name }) => {
      const part = makePart(component, [slider.id], name);
      const travel = s.steps * s.cell;
      // Moving left brings the next cell under the window.
      setJointType(component, part, "slide");
      updateJoint(component, part, { to: { x: -travel, y: 0 }, steps: s.steps });
    },
  };
}

/** A window cut into the layer it is inserted above, if that layer is on the same level. */
export function windowPreset(o: Pt): MechanicsPreset {
  const hole = windowRect("Window", o, 10, 10);
  return {
    nodes: [hole],
    rig: (component, { target }) => {
      const node = target ? findNode(component.face, target) : undefined;
      if (!node || !component.face.children.some((n) => n.id === target)) return;
      node.mask = hole.id;
      node.maskMode = "subtract";
    },
  };
}
