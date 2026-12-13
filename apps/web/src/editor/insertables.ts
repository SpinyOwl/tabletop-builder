import {
  createNode,
  createOutlineLayer,
  dialPreset,
  parseRichText,
  sliderPreset,
  windowPreset,
  type MechanicsPreset,
  type Node,
  type RigOptions,
  type Template,
  localizeNodes,
} from "@ttb/core";
import {
  CircleDot,
  FoldHorizontal,
  RectangleHorizontal,
  SlidersHorizontal,
  Spline,
  SquareDashed,
  type LucideIcon,
} from "lucide-react";
import type { MessageKey } from "../i18n/messages";
import { useI18n } from "../i18n/useI18n";
import type { HotkeyId } from "../keymap/catalog";
import { straightLine } from "./dielines";
import { NODE_ICONS } from "./nodeIcons";

const AT = { x: 5, y: 5, rotate: 0, scaleX: 1, scaleY: 1 };
const ARC_WIDTH = 50;

/** Rigs inserted layers on the template; the caller supplies where they went. */
export type Rig = (template: Template, options: Omit<RigOptions, "name">) => void;

/** A ready-made element: static layers, or an interaction (layers plus a rig). */
export interface Insertable {
  label: MessageKey;
  icon: LucideIcon;
  hotkey: HotkeyId;
  /** The layers to add; an interaction also rigs them as a part named `name`. */
  make(name: string): { nodes: Node[]; rig?: Rig };
}

/** A guide-only arc with a text node laid along it. */
function textOnArc(): Node[] {
  const w = ARC_WIDTH;
  const arc = createNode({
    type: "path",
    name: "Arc",
    d: `M0 ${w / 4} Q ${w / 2} ${-w / 4} ${w} ${w / 4}`,
    style: { stroke: "#93b2e2", strokeWidth: 0.3 },
    export: { print: false, digital: false, guide: true, lowInk: false },
    transform: AT,
  });
  const label = createNode({
    type: "text",
    name: "Text on arc",
    box: { w, h: 6, fit: "none" },
    content: parseRichText("Text on arc"),
    onPath: arc.id,
    textStyle: {
      font: "Noto Sans",
      size: 4,
      weight: 700,
      fill: "#1b1b1f",
      align: "center",
      valign: "top",
      lineHeight: 1.2,
      letterSpacing: 0.2,
    },
  });
  return [arc, label];
}

/** How a ready-made element shows on the bar: its name, icon and shortcut. */
type InsertableLook = Pick<Insertable, "label" | "icon" | "hotkey">;

function staticItem(look: InsertableLook, nodes: () => Node[]): Insertable {
  return { ...look, make: () => ({ nodes: nodes() }) };
}

const DIELINE_LENGTH = 40;

/** A straight fold or cut line, turned by the layer's angle. */
function dieline(kind: "fold" | "cut", name: string): Node[] {
  return [
    createNode({ type: "dieline", name, kind, d: straightLine(DIELINE_LENGTH), transform: AT }),
  ];
}

/** Static ready-made elements, by name: they print as drawn. */
export const INSERTS = {
  // The editor fills its path from the template outline as soon as it is added.
  outline: staticItem(
    { label: "node.outline", icon: SquareDashed, hotkey: "editor.insert.outline" },
    () => [createOutlineLayer("Shape outline")],
  ),
  // A fold on the face makes the template a folding layout (both sides on one sheet).
  fold: staticItem(
    { label: "dieline.fold", icon: FoldHorizontal, hotkey: "editor.insert.fold" },
    () => dieline("fold", "Fold line"),
  ),
  cut: staticItem(
    { label: "dieline.cut", icon: NODE_ICONS.dieline, hotkey: "editor.insert.cut" },
    () => dieline("cut", "Cut line"),
  ),
  // Cuts through the layer (or moving part) it lands on; the cut line follows it.
  hole: staticItem(
    { label: "node.hole", icon: NODE_ICONS.hole, hotkey: "editor.insert.hole" },
    () => [createNode({ type: "hole", name: "Hole", w: 10, h: 10, radius: 1, transform: AT })],
  ),
  textOnArc: staticItem(
    { label: "node.textOnArc", icon: Spline, hotkey: "editor.insert.textOnArc" },
    textOnArc,
  ),
  repeat: staticItem(
    { label: "node.repeat", icon: NODE_ICONS.repeat, hotkey: "editor.insert.repeat" },
    () => [
      createNode({
        type: "repeat",
        name: "Pips",
        count: 3,
        spacing: 1,
        child: createNode({ type: "ellipse", name: "Pip", w: 4, h: 4, style: { fill: "#c0392b" } }),
        transform: AT,
      }),
    ],
  ),
  grid: staticItem(
    { label: "node.grid", icon: NODE_ICONS.grid, hotkey: "editor.insert.grid" },
    () => [
      createNode({
        type: "grid",
        name: "Grid",
        kind: "hex",
        cols: 4,
        rows: 4,
        cell: 10,
        style: { stroke: "#34588c" },
        transform: AT,
      }),
    ],
  ),
  track: staticItem(
    { label: "node.track", icon: NODE_ICONS.track, hotkey: "editor.insert.track" },
    () => [createNode({ type: "track", name: "Track", w: 60, h: 60, size: 10, transform: AT })],
  ),
  gear: staticItem(
    { label: "node.gear", icon: NODE_ICONS.gear, hotkey: "editor.insert.gear" },
    () => [
      createNode({
        type: "gear",
        name: "Gear",
        teeth: 12,
        outerR: 15,
        innerR: 12,
        style: { fill: "#93b2e2", stroke: "#34588c" },
        transform: AT,
      }),
    ],
  ),
  // The inspector picks the markup that fills it.
  html: staticItem(
    { label: "node.html", icon: NODE_ICONS.html, hotkey: "editor.insert.html" },
    () => [createNode({ type: "html", name: "HTML", w: 40, h: 25, transform: AT })],
  ),
} satisfies Record<string, Insertable>;

/** Static ready-made elements in the order menus list them. */
export const STATIC_INSERTS: Insertable[] = Object.values(INSERTS);

function interaction(look: InsertableLook, preset: (at: typeof AT) => MechanicsPreset): Insertable {
  return {
    ...look,
    make: (name) => {
      const made = preset(AT);
      return { nodes: made.nodes, rig: (c, o) => made.rig(c, { ...o, name }) };
    },
  };
}

/** Interactions: moving parts that turn or slide; face side only, since parts are rigged there. */
export const INTERACTION_INSERTS: Insertable[] = [
  interaction({ label: "insert.dial", icon: CircleDot, hotkey: "editor.insert.dial" }, dialPreset),
  interaction(
    { label: "insert.slider", icon: SlidersHorizontal, hotkey: "editor.insert.slider" },
    sliderPreset,
  ),
  interaction(
    { label: "insert.window", icon: RectangleHorizontal, hotkey: "editor.insert.window" },
    windowPreset,
  ),
];

/** Adds layers to the open template, rigging them when `rig` is given. */
export type InsertNodes = (nodes: Node[], rig?: Rig) => void;

/** Inserts a ready-made element, its layer names in the project's language. */
export function useInsertable(onInsert: InsertNodes): (item: Insertable) => void {
  const { t, locale } = useI18n();
  return (item) => {
    const { nodes, rig } = item.make(t(item.label));
    onInsert(localizeNodes(nodes, locale), rig);
  };
}
