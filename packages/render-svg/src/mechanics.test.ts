import { describe, expect, it } from "vitest";
import {
  createComponent,
  createGroup,
  createNode,
  createProject,
  JointSchema,
  PartSchema,
} from "@ttb/core";
import { createContext } from "./context";
import { toSvgString } from "./el";
import { cardMechanics, type MechanicsMode } from "./mechanics";
import { renderComponentSvg, renderSide } from "./render";

const at = (x: number, y: number) => ({ x, y, rotate: 0, scaleX: 1, scaleY: 1 });

function hero(fastener: Record<string, unknown> = { kind: "brad" }) {
  const disc = createNode({ type: "ellipse", id: "disc", w: 40, h: 40, style: { fill: "#eee" } });
  const dial = createNode({ type: "group", id: "dial", children: [disc], transform: at(5, 90) });
  const strip = createNode({ type: "rect", id: "strip", w: 50, h: 10, transform: at(50, 100) });
  const base = createNode({ type: "rect", id: "base", w: 100, h: 140, style: { fill: "#fa0" } });
  const c = createComponent("character", {
    width: 100,
    height: 140,
    face: createGroup([dial, strip, base]),
  });
  c.parts = [
    PartSchema.parse({ id: "p1", name: "Dial", nodes: ["dial"] }),
    PartSchema.parse({ id: "p2", name: "Slider", nodes: ["strip"] }),
  ];
  c.joints = [
    JointSchema.parse({
      type: "rotate",
      id: "j1",
      part: "p1",
      pivot: { x: 25, y: 110 },
      steps: 12,
      fastener,
    }),
    JointSchema.parse({
      type: "slide",
      id: "j2",
      part: "p2",
      from: { x: 0, y: 0 },
      to: { x: -35, y: 0 },
      steps: 5,
    }),
  ];
  return c;
}

const svg = (mechanics?: MechanicsMode, c = hero()) =>
  toSvgString(renderComponentSvg(c, "face", createContext({ target: "print", mechanics })));

describe("moving parts rendering", () => {
  it("draws everything at rest without a mode", () => {
    const out = svg();
    expect(out).toContain("<ellipse");
    expect(out).not.toContain("rotate(");
    expect(out).not.toContain("data-pivot-marks");
  });

  it("turns and shifts parts in the assembled mode, around the pivot in the part's parent", () => {
    const out = svg({ kind: "assembled", values: { j1: 2, j2: 1 } });
    expect(out).toContain('transform="rotate(-60 25 110) translate(5 90)"');
    expect(out).toContain('transform="translate(-7 0) translate(50 100)"');
  });

  it("leaves separate parts out of the base and marks the pivot hole", () => {
    const out = svg({ kind: "base" });
    expect(out).not.toContain("<ellipse");
    expect(out).toContain('fill="#fa0"');
    expect(out).toContain('<circle cx="25" cy="110" r="1.5" fill="#fff"');
  });

  it("draws one part alone with its hole", () => {
    const out = svg({ kind: "part", part: "p1" });
    expect(out).toContain("<ellipse");
    expect(out).not.toContain('fill="#fa0"');
    expect(out).not.toContain('width="50"');
    expect(out).toContain('r="1.5"');
  });

  it("marks the centre with a cross when the dial has no fastener hole", () => {
    const out = svg({ kind: "base" }, hero({ kind: "none" }));
    expect(out).not.toContain("<circle");
    expect(out).toContain('d="M23.5 110h3M25 108.5v3"');
  });

  it("uses a custom hole diameter", () => {
    expect(svg({ kind: "base" }, hero({ kind: "grommet", hole: 6 }))).toContain('r="3"');
  });

  it("fades the base layers when asked, for the editor", () => {
    const out = svg({ kind: "assembled", values: {}, fadeBase: 0.4 });
    expect(out.match(/opacity="0.4"/g)).toHaveLength(1);
  });
});

describe("card mechanics", () => {
  it("assembles each joint at its start, filled from the card's fields", () => {
    const project = createProject("Heroes", "dial");
    const card = project.components[0]!;
    const ctx = createContext({ resolveField: (n) => (n === "Health" ? "4" : undefined) });
    const joint = card.joints[0]!;
    expect(cardMechanics(card, ctx)).toEqual({ kind: "assembled", values: { [joint.id]: 4 } });
    expect(cardMechanics(card, createContext())).toEqual({
      kind: "assembled",
      values: { [joint.id]: 0 },
    });
    expect(cardMechanics(createProject("x", "deck").components[0]!, ctx)).toBeUndefined();
  });

  it("draws a card's dial turned to its start when no mode is given", () => {
    const card = createProject("Heroes", "dial").components[0]!;
    const ctx = createContext({ resolveField: (n) => (n === "Health" ? "3" : undefined) });
    const svg = toSvgString(renderSide(card, "face", ctx).content);
    expect(svg).toContain("rotate(-90 ");
  });
});
