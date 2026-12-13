import { describe, expect, it } from "vitest";
import { createGroup, createNode, createTemplate, makePart, moveToNewPly } from "@ttb/core";
import { createContext, type RenderTarget } from "./context";
import { toSvgString } from "./el";
import { renderSide } from "./render";

const hole = (id: string) =>
  createNode({
    type: "hole",
    id,
    w: 10,
    h: 6,
    transform: { x: 5, y: 5, rotate: 0, scaleX: 1, scaleY: 1 },
  });
const rect = (id: string) =>
  createNode({ type: "rect", id, w: 63, h: 88, style: { fill: "#f00" } });

const draw = (t: ReturnType<typeof createTemplate>, target: RenderTarget = "editor") =>
  toSvgString(renderSide(t, "face", createContext({ target })).content);
const defs = (t: ReturnType<typeof createTemplate>) =>
  renderSide(t, "face", createContext({ target: "print" }))
    .defs.map(toSvgString)
    .join("");

describe("holes", () => {
  it("cut an unlayered face and show a dashed frame only in the editor", () => {
    const t = createTemplate("card", { face: createGroup([rect("a"), hole("h")]) });
    expect(draw(t)).toContain('data-hole="true"');
    const print = draw(t, "print");
    expect(print).not.toContain("data-hole");
    expect(print).toMatch(/mask="url\(#h_/);
    expect(defs(t)).toContain('fill="#000"');
  });

  it("cut only the layer they sit on", () => {
    const t = createTemplate("card", {
      face: createGroup([rect("bottom"), rect("top"), hole("h")]),
    });
    moveToNewPly(t, ["bottom"], { name: "Bottom", side: "below" });
    const svg = draw(t, "print");
    expect(svg.match(/mask="url\(#h_/g)).toHaveLength(1);
    const masked = svg.slice(svg.indexOf('mask="url(#h_'));
    expect(masked).toContain('fill="#f00"');
    expect(svg.indexOf("h_")).toBeGreaterThan(svg.indexOf('fill="#f00"'));
  });

  it("in a moving part cut the part, not the layer under it", () => {
    const disc = createGroup([rect("disc"), hole("h")], "Disc");
    const t = createTemplate("card", { face: createGroup([rect("base"), disc]) });
    makePart(t, [disc.id], "Dial");
    const svg = draw(t, "print");
    expect(svg).toContain(`mask="url(#h_${disc.id})"`);
    expect(svg).not.toContain(`h_${t.face.id}`);
  });

  it("leave a face without holes untouched", () => {
    const t = createTemplate("card", { face: createGroup([rect("a")]) });
    expect(draw(t, "print")).not.toContain("mask=");
  });
});
