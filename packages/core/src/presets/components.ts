import type { Component, ComponentKind } from "../model/component";
import { createComponent, createGroup, createNode } from "../model/factory";
import type { Node, TextStyle } from "../model/node";
import { parseRichText } from "../model/richtext";

/** Component presets offered when adding a component. */
export interface ComponentPreset {
  id: string;
  kind: ComponentKind;
  name: { ru: string; en: string };
  build(): Component;
}

const T = (x: number, y: number, rotate = 0) => ({ x, y, rotate, scaleX: 1, scaleY: 1 });

const INK = "#1b1b1f";
const ACCENT = "#34588c";
const PAPER = "#f4efe4";

/** Text frame position and size in mm: x, y, width, height. */
type Frame = readonly [x: number, y: number, w: number, h: number];

function text(
  name: string,
  markup: string,
  [x, y, w, h]: Frame,
  style: Partial<TextStyle> = {},
  fit: "none" | "shrink" | "grow" = "shrink",
): Node {
  return createNode({
    type: "text",
    name,
    transform: T(x, y),
    box: { w, h, fit },
    content: parseRichText(markup),
    textStyle: {
      font: "Noto Sans",
      size: 3.2,
      weight: 400,
      fill: INK,
      align: "start",
      valign: "top",
      lineHeight: 1.25,
      letterSpacing: 0,
      ...style,
    },
  });
}

/** Background covering trim + bleed. */
function background(w: number, h: number, fill: string, bleed = 3): Node {
  return createNode({
    type: "rect",
    name: "Background",
    transform: T(-bleed, -bleed),
    w: w + 2 * bleed,
    h: h + 2 * bleed,
    style: { fill },
  });
}

function artSlot(x: number, y: number, w: number, h: number, radius = 1.5): Node {
  return createNode({
    type: "rect",
    name: "Art",
    transform: T(x, y),
    w,
    h,
    style: { fill: "#cfd6e0", stroke: INK, strokeWidth: 0.3, radius },
  });
}

function card(name: string, children: Node[], w = 63, h = 88, radius = 3): Component {
  return createComponent("card", {
    name,
    width: w,
    height: h,
    radius,
    face: createGroup(children, "Face"),
  });
}

export const COMPONENT_PRESETS: readonly ComponentPreset[] = [
  {
    id: "classic",
    kind: "card",
    name: { ru: "Классика", en: "Classic" },
    build: () =>
      card("Classic", [
        background(63, 88, PAPER),
        createNode({
          type: "rect",
          name: "Frame",
          transform: T(3, 3),
          w: 57,
          h: 82,
          style: { stroke: ACCENT, strokeWidth: 0.8, radius: 2 },
        }),
        text("Name", "{{Name}}", [6, 7, 40, 7], { size: 4.2, weight: 700 }),
        createNode({
          type: "ellipse",
          name: "Cost gem",
          transform: T(48, 5),
          w: 10,
          h: 10,
          style: { fill: ACCENT },
        }),
        text("Cost", "{{Cost}}", [48, 5, 10, 10], {
          size: 5,
          weight: 700,
          fill: "#fff",
          align: "center",
          valign: "middle",
        }),
        artSlot(6, 16, 51, 34),
        text("Text", "{{Text}}", [6, 53, 51, 27]),
      ]),
  },
  {
    id: "spell",
    kind: "card",
    name: { ru: "Заклинание", en: "Spell" },
    build: () =>
      card("Spell", [
        background(63, 88, "#2b2f3a"),
        createNode({
          type: "rect",
          name: "Panel",
          transform: T(3, 3),
          w: 57,
          h: 82,
          style: { fill: PAPER, radius: 2.5 },
        }),
        createNode({
          type: "rect",
          name: "Banner",
          transform: T(3, 3),
          w: 57,
          h: 10,
          style: { fill: ACCENT, radius: 2.5 },
        }),
        text("Name", "{{Name}}", [6, 4.5, 42, 7], {
          size: 4,
          weight: 700,
          fill: "#fff",
          valign: "middle",
        }),
        createNode({
          type: "ellipse",
          name: "Cost gem",
          transform: T(49, 2),
          w: 12,
          h: 12,
          style: { fill: "#c0392b", stroke: "#fff", strokeWidth: 0.6 },
          effects: [{ type: "shadow", dx: 0.3, dy: 0.4, blur: 0.8, color: "rgba(0,0,0,0.45)" }],
        }),
        text("Cost", "{{Cost}}", [49, 2, 12, 12], {
          size: 5.5,
          weight: 700,
          fill: "#fff",
          align: "center",
          valign: "middle",
        }),
        artSlot(6, 15, 51, 32, 1),
        text("Type", "*{{Type}}*", [6, 48.5, 51, 4.5], { size: 2.8, fill: ACCENT }),
        createNode({
          type: "rect",
          name: "Divider",
          transform: T(6, 53.5),
          w: 51,
          h: 0.3,
          style: { fill: ACCENT },
        }),
        text("Text", "{{Text}}", [6, 55.5, 51, 23]),
        text("Footer", "{{$index}}/{{$total}}", [6, 80.5, 51, 3.5], {
          size: 2.2,
          fill: "#5c5c66",
          align: "end",
        }),
      ]),
  },
  {
    id: "unit",
    kind: "card",
    name: { ru: "Существо", en: "Unit" },
    build: () =>
      card("Unit", [
        background(63, 88, "#e8e2d4"),
        artSlot(0, 0, 63, 50, 0),
        createNode({
          type: "rect",
          name: "Name plate",
          transform: T(4, 44),
          w: 55,
          h: 9,
          style: { fill: INK, radius: 1.5 },
        }),
        text("Name", "{{Name}}", [6, 45, 51, 7], {
          size: 4,
          weight: 700,
          fill: "#fff",
          align: "center",
          valign: "middle",
        }),
        text("Text", "{{Text}}", [6, 56, 51, 19], { align: "center" }),
        createNode({
          type: "ellipse",
          name: "Attack bg",
          transform: T(3, 74),
          w: 11,
          h: 11,
          style: { fill: "#c0392b" },
        }),
        text("Attack", "{{Attack}}", [3, 74, 11, 11], {
          size: 5,
          weight: 700,
          fill: "#fff",
          align: "center",
          valign: "middle",
        }),
        createNode({
          type: "ellipse",
          name: "Health bg",
          transform: T(49, 74),
          w: 11,
          h: 11,
          style: { fill: "#2b7a4b" },
        }),
        text("Health", "{{Health}}", [49, 74, 11, 11], {
          size: 5,
          weight: 700,
          fill: "#fff",
          align: "center",
          valign: "middle",
        }),
      ]),
  },
  {
    id: "minimal",
    kind: "card",
    name: { ru: "Только текст", en: "Text only" },
    build: () =>
      card("Text only", [
        background(63, 88, "#ffffff"),
        createNode({
          type: "rect",
          name: "Border",
          transform: T(4, 4),
          w: 55,
          h: 80,
          style: { stroke: INK, strokeWidth: 0.35, radius: 1.5 },
        }),
        text("Name", "{{Name}}", [8, 9, 47, 8], { size: 4.5, weight: 700, align: "center" }),
        text("Text", "{{Text}}", [8, 22, 47, 56], { size: 3.4, align: "center", valign: "middle" }),
      ]),
  },
  {
    id: "tarot",
    kind: "card",
    name: { ru: "Таро", en: "Tarot" },
    build: () =>
      card(
        "Tarot",
        [
          background(70, 120, "#1d2436"),
          artSlot(5, 5, 60, 96, 2),
          createNode({
            type: "rect",
            name: "Name plate",
            transform: T(5, 104),
            w: 60,
            h: 11,
            style: { fill: "#c9a227", radius: 2 },
          }),
          text("Name", "{{Name}}", [7, 105, 56, 9], {
            font: "Noto Serif",
            size: 5,
            weight: 700,
            fill: "#1d2436",
            align: "center",
            valign: "middle",
          }),
        ],
        70,
        120,
        4,
      ),
  },
  {
    id: "token",
    kind: "token",
    name: { ru: "Круглый жетон", en: "Round token" },
    build: () =>
      createComponent("token", {
        name: "Token",
        width: 25,
        height: 25,
        radius: 12.5,
        bleed: 2,
        face: createGroup(
          [
            createNode({
              type: "ellipse",
              name: "Disc",
              transform: T(-2, -2),
              w: 29,
              h: 29,
              style: { fill: ACCENT },
            }),
            createNode({
              type: "ellipse",
              name: "Ring",
              transform: T(2, 2),
              w: 21,
              h: 21,
              style: { stroke: "#fff", strokeWidth: 0.6 },
            }),
            text(
              "Icon",
              ":star:",
              [5, 5, 15, 15],
              { size: 12, fill: "#fff", align: "center", valign: "middle" },
              "none",
            ),
          ],
          "Face",
        ),
      }),
  },
  {
    id: "character",
    kind: "character",
    name: { ru: "Лист персонажа", en: "Character sheet" },
    build: () =>
      createComponent("character", {
        name: "Character",
        width: 148,
        height: 210,
        radius: 4,
        face: createGroup(
          [
            background(148, 210, PAPER),
            text("Name", "{{Name}}", [10, 10, 90, 12], {
              font: "Noto Serif",
              size: 8,
              weight: 700,
            }),
            text("Class", "*{{Class}}*", [10, 22, 90, 6], { size: 4, fill: ACCENT }),
            artSlot(100, 10, 38, 50, 2),
            ...["Health", "Mana", "Speed"].flatMap((stat, i) => [
              createNode({
                type: "rect",
                name: `${stat} box`,
                transform: T(10 + i * 30, 34),
                w: 26,
                h: 26,
                style: { stroke: INK, strokeWidth: 0.4, radius: 2 },
              }),
              text(stat, stat, [10 + i * 30, 35, 26, 5], { size: 3, align: "center" }, "none"),
              text(`${stat} value`, `{{${stat}}}`, [10 + i * 30, 41, 26, 17], {
                size: 9,
                weight: 700,
                align: "center",
                valign: "middle",
              }),
            ]),
            createNode({
              type: "rect",
              name: "Abilities",
              transform: T(10, 68),
              w: 128,
              h: 130,
              style: { stroke: INK, strokeWidth: 0.4, radius: 2 },
            }),
            text("Abilities text", "{{Abilities}}", [14, 72, 120, 122], { size: 4 }),
          ],
          "Face",
        ),
      }),
  },
];

export function findComponentPreset(id: string): ComponentPreset | undefined {
  return COMPONENT_PRESETS.find((t) => t.id === id);
}
