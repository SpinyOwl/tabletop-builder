import { describe, expect, it } from "vitest";
import { createNode, createProject, createTemplate, type Project } from "@ttb/core";
import { produce } from "immer";
import { ancestorsOf, copyShapeFrom, shapeFromFigure, svgToShape } from "./shapeSources";

function setup() {
  const template = createTemplate("token", { id: "t", width: 30, height: 30 });
  const circle = createNode({ type: "ellipse", id: "c", w: 10, h: 10 });
  const group = createNode({
    type: "group",
    id: "g",
    children: [circle],
    transform: { x: 5, y: 5, rotate: 0, scaleX: 1, scaleY: 1 },
  });
  template.face.children.push(group);
  let project: Project = { ...createProject("P"), templates: [template] };
  const update = (recipe: (d: Project) => void) => void (project = produce(project, recipe));
  return { update, current: () => project.templates[0]!, circle, group };
}

describe("shape sources", () => {
  it("lists the groups a node sits in, outermost first", () => {
    const { current } = setup();
    expect(ancestorsOf(current().face, "c").map((n) => n.id)).toEqual(["g"]);
  });

  it("makes a figure the outline; the box and art move to its bounds", () => {
    const { update, current, circle } = setup();
    expect(shapeFromFigure(update, current(), circle)).toBe(true);
    expect(current().shape.kind).toBe("custom");
    expect(current()).toMatchObject({ width: 10, height: 10 });
    expect(current().face.children[0]!.transform).toMatchObject({ x: 0, y: 0 });
  });

  it("copies a preset with its corner radius", () => {
    const { update, current } = setup();
    const source = createTemplate("card", { shape: { kind: "rect" }, radius: 3 });
    let steps = 0;
    copyShapeFrom((recipe) => (steps++, update(recipe)), "t", source);
    expect(current()).toMatchObject({ shape: { kind: "rect" }, radius: 3, width: 30 });
    expect(steps).toBe(1);
  });

  it("reads the closed shapes of an SVG and ignores the rest", () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg"><text>x</text>
      <rect width="10" height="5"/><circle cx="20" cy="2" r="2"/></svg>`;
    expect(svgToShape(svg)?.contours).toHaveLength(2);
    expect(svgToShape("<svg xmlns='http://www.w3.org/2000/svg'><text/></svg>")).toBeUndefined();
    expect(svgToShape("not svg")).toBeUndefined();
    const clipped = `<svg xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="c">
      <rect width="99" height="99"/></clipPath></defs><rect width="10" height="5"/></svg>`;
    expect(svgToShape(clipped)?.contours).toHaveLength(1);
  });
});
