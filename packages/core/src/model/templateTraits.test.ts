import { describe, expect, it } from "vitest";
import { pathToCustomShape } from "../shape/convert";
import { createTemplate, createGroup, createNode } from "./factory";
import type { Template } from "./template";
import type { Node } from "./node";
import { templateTraits } from "./templateTraits";

const withFace = (nodes: Node[], init: Partial<Template> = {}) =>
  createTemplate("card", { ...init, face: createGroup([createGroup(nodes)]) });

const fold = () => createNode({ type: "dieline", d: "M0 0H10", kind: "fold" });
const cut = () => createNode({ type: "dieline", d: "M0 0H10", kind: "cut" });
const html = () => createNode({ type: "html", w: 10, h: 10 });
const track = () => createNode({ type: "track", w: 100, h: 100 });
const grid = () => createNode({ type: "grid", kind: "square", cols: 2, rows: 2, cell: 10 });

describe("templateTraits", () => {
  it("names the outline from shape and proportions", () => {
    const shape = (init: Partial<Template>) => templateTraits(withFace([], init)).shape;
    expect(shape({ width: 63, height: 88 })).toBe("portrait");
    expect(shape({ width: 88, height: 63 })).toBe("landscape");
    expect(shape({ shape: { kind: "ellipse" } })).toBe("round");
    expect(shape({ shape: { kind: "hex", orientation: "flat" } })).toBe("hex");
    expect(shape({ shape: pathToCustomShape("M0 0H1V1Z")! })).toBe("outline");
  });

  it("finds features on either side, in badge order", () => {
    const c = withFace([track(), html()]);
    c.back = createGroup([grid(), fold()]);
    expect(templateTraits(c).features).toEqual(["html", "grid", "track", "fold"]);
  });

  it("finds dials and sliders from joints", () => {
    const c = withFace([], {
      joints: [
        { type: "slide", id: "s", part: "p", from: { x: 0, y: 0 }, to: { x: 1, y: 0 } },
        {
          type: "rotate",
          id: "r",
          part: "p",
          pivot: { x: 0, y: 0 },
          fastener: { kind: "brad" },
        },
      ],
    });
    expect(templateTraits(c).features).toEqual(["dial", "slider"]);
  });

  it("has no features for plain content and cut lines", () => {
    expect(templateTraits(withFace([cut()])).features).toEqual([]);
  });
});
