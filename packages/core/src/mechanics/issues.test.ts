import { describe, expect, it } from "vitest";
import { createComponent, createGroup, createNode } from "../model/factory";
import { JointSchema, PartSchema } from "../model/component";
import { faceBounds, mechanicsIssues, windowNodes } from "./issues";

function heroCard() {
  const dial = createNode({
    type: "ellipse",
    id: "dial",
    w: 40,
    h: 40,
    transform: { x: 5, y: 90, rotate: 0, scaleX: 1, scaleY: 1 },
  });
  const hole = createNode({
    type: "rect",
    id: "win",
    w: 10,
    h: 8,
    transform: { x: 20, y: 92, rotate: 0, scaleX: 1, scaleY: 1 },
  });
  const base = createNode({
    type: "rect",
    id: "base",
    w: 100,
    h: 140,
    mask: "win",
    maskMode: "subtract",
  });
  const face = createGroup([dial, base, hole]);
  const c = createComponent("character", { width: 100, height: 140, face });
  c.parts = [PartSchema.parse({ id: "p", name: "Dial", nodes: ["dial"] })];
  c.joints = [
    JointSchema.parse({ type: "rotate", id: "j", part: "p", pivot: { x: 25, y: 110 }, steps: 12 }),
  ];
  return c;
}

describe("mechanicsIssues", () => {
  it("finds nothing on a working dial", () => {
    expect(mechanicsIssues(heroCard())).toEqual([]);
  });

  it("reports a pivot outside its part and a part without a joint", () => {
    const c = heroCard();
    c.joints[0] = { ...c.joints[0]!, pivot: { x: 90, y: 10 } } as (typeof c.joints)[0];
    c.parts.push(PartSchema.parse({ id: "q", name: "Loose", nodes: ["gone"] }));
    expect(mechanicsIssues(c)).toEqual([
      { kind: "missingPartNode", part: "q", node: "gone" },
      { kind: "partWithoutJoint", part: "q" },
      { kind: "pivotOutsidePart", joint: "j" },
    ]);
  });

  it("reports a window over no part and a joint without a part", () => {
    const c = heroCard();
    c.face.children[2]!.transform.x = 80;
    c.joints.push(
      JointSchema.parse({
        type: "slide",
        id: "s",
        part: "nope",
        from: { x: 0, y: 0 },
        to: { x: 1, y: 0 },
      }),
    );
    expect(mechanicsIssues(c)).toEqual([
      { kind: "jointWithoutPart", joint: "s" },
      { kind: "windowOverNothing", node: "win" },
    ]);
  });
});

describe("faceBounds", () => {
  it("adds the offsets of ancestor groups", () => {
    const inner = createNode({
      type: "rect",
      id: "r",
      w: 4,
      h: 2,
      transform: { x: 1, y: 1, rotate: 0, scaleX: 1, scaleY: 1 },
    });
    const group = createGroup([inner]);
    group.transform.x = 10;
    expect(faceBounds(createGroup([group]), "r")).toEqual({ x: 11, y: 1, w: 4, h: 2 });
    expect(windowNodes(heroCard().face)).toEqual(["win"]);
  });
});

describe("face bounds of a group", () => {
  it("fits the group's children, not its origin", () => {
    const disc = createNode({
      type: "ellipse",
      id: "d",
      w: 10,
      h: 10,
      transform: { x: 20, y: 30, rotate: 0, scaleX: 1, scaleY: 1 },
    });
    const group = createGroup([disc], "G");
    group.transform.x = 5;
    const face = createGroup([group], "Face");
    expect(faceBounds(face, group.id)).toEqual({ x: 25, y: 30, w: 10, h: 10 });
  });
});
