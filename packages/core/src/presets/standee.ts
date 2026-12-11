import type { Component } from "../model/component";
import { createComponent, createGroup, createNode } from "../model/factory";
import type { GroupNode, Node } from "../model/node";
import type { ComponentPreset } from "./components";
import { ACCENT, INK, PAPER, T, background, text } from "./presetNodes";

/** Figure width and height, and the depth of each base tab, in mm. */
const WIDTH = 25;
const FIGURE = 45;
const BASE = 18;
const BLEED = 2;

/** Where each strip of the flat piece starts, top to bottom. */
const TOP_BASE = 0;
const BACK = BASE;
const FRONT = BASE + FIGURE;
const BOTTOM_BASE = BASE + 2 * FIGURE;
const HEIGHT = 2 * BASE + 2 * FIGURE;

/** One side of the figure: paper, art window and the bound name, drawn from its own top-left. */
function figureSide(name: string): Node[] {
  const pad = 2;
  return [
    background(WIDTH, FIGURE, PAPER, 0),
    createNode({
      type: "rect",
      name: "Art",
      transform: T(pad, pad),
      w: WIDTH - 2 * pad,
      h: FIGURE - 12,
      style: { fill: "#cfd6e0", stroke: INK, strokeWidth: 0.3, radius: 1 },
    }),
    text(name, "{{Name}}", [pad, FIGURE - 9, WIDTH - 2 * pad, 7], {
      size: 3.4,
      weight: 700,
      align: "center",
      valign: "middle",
    }),
  ];
}

/** A strip of the piece moved to `y`; turned half a circle when it faces the other way once folded. */
function strip(name: string, y: number, children: Node[], turned = false): GroupNode {
  const group = createGroup(children, name);
  group.transform = T(0, y, turned ? 180 : 0);
  return group;
}

const baseTab = (name: string, y: number, turned: boolean) =>
  strip(name, y, [background(WIDTH, BASE, ACCENT, 0)], turned);

const fold = (y: number): Node =>
  createNode({ type: "dieline", name: "Fold", d: `M0 ${y}H${WIDTH}`, kind: "fold" });

/**
 * A folding standee printed on one side: base tab, back, front, base tab.
 * Folded at the top of the figure, front and back are glued together; the
 * tabs fold out to stand on. The back and top tab are turned so they read
 * the right way up after folding. Every strip fills its own box, so a turn
 * about its centre keeps it in place.
 */
function buildStandee(): Component {
  const face = createGroup(
    [
      background(WIDTH, HEIGHT, PAPER, BLEED),
      baseTab("Top base", TOP_BASE, true),
      strip("Back", BACK, figureSide("Back name"), true),
      strip("Front", FRONT, figureSide("Name")),
      baseTab("Bottom base", BOTTOM_BASE, false),
      fold(BACK),
      fold(FRONT),
      fold(BOTTOM_BASE),
    ],
    "Face",
  );
  return createComponent("token", {
    name: "Standee",
    width: WIDTH,
    height: HEIGHT,
    radius: 0,
    bleed: BLEED,
    safe: 2,
    face,
  });
}

export const STANDEE_PRESET: ComponentPreset = {
  id: "standee",
  kind: "token",
  name: { ru: "Стоячая фигурка", en: "Standee" },
  build: buildStandee,
};
