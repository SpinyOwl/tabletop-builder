import { describe, expect, it } from "vitest";
import { createProject, createTemplate, pathToCustomShape, type Project } from "@ttb/core";
import { produce } from "immer";
import {
  dragShape,
  finishShapeDrag,
  hitOf,
  startPointsDrag,
  type ShapeDocument,
} from "./shapeDrag";
import { addPrimitive, penPlace } from "./shapeTools";

function setup() {
  const template = createTemplate("token", { id: "t", width: 10, height: 10 });
  template.shape = pathToCustomShape("M0 0H10V10H0Z")!;
  let project: Project = { ...createProject("P"), templates: [template] };
  const steps: string[] = [];
  const doc: ShapeDocument = {
    begin: () => steps.push("begin"),
    commit: () => steps.push("commit"),
    update: (recipe) => void (project = produce(project, recipe)),
  };
  const shape = () => {
    const s = project.templates[0]!.shape;
    if (s.kind !== "custom") throw new Error("not custom");
    return s;
  };
  return { doc, shape, steps, template: () => project.templates[0]! };
}

describe("shape drag", () => {
  it("reads points and handles from the pressed element", () => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    el.setAttribute("data-point", "0:3");
    expect(hitOf(el)).toEqual({ at: { contour: 0, index: 3 } });
    el.removeAttribute("data-point");
    el.setAttribute("data-handle", "1:2:out");
    expect(hitOf(el)).toEqual({ at: { contour: 1, index: 2 }, side: "out" });
    expect(hitOf(null)).toBeUndefined();
  });

  it("moves the picked points by the pointer, snapped, and fits the box on release", () => {
    const { doc, shape, steps, template } = setup();
    const lead = { contour: 0, index: 1 };
    const drag = startPointsDrag(shape(), lead, [lead], { x: 10.2, y: 0.1 });
    dragShape(doc, "t", drag, { p: { x: 14.3, y: 0.1 }, step: 0.5 });
    expect(shape().contours[0]!.points[1]).toMatchObject({ x: 14, y: 0 });
    const shift = finishShapeDrag(doc, "t");
    expect(shift).toEqual({ x: 0, y: 0 });
    expect(template().width).toBe(14);
    expect(steps).toEqual(["commit"]);
  });

  it("moves a handle", () => {
    const { doc, shape } = setup();
    const at = { contour: 0, index: 0 };
    dragShape(doc, "t", { kind: "handle", at, side: "out" }, { p: { x: 3, y: -2 }, step: 0 });
    expect(shape().contours[0]!.points[0]!.out).toEqual({ x: 3, y: -2 });
  });

  it("starts a new pen contour when the one it was drawing is gone", () => {
    const { doc, shape, steps } = setup();
    const step = penPlace(doc, "t", { contour: 5 }, { x: 1, y: 1 });
    expect(step).toEqual({ pen: { start: { x: 1, y: 1 } } });
    expect(shape().contours).toHaveLength(1);
    expect(steps).toEqual(["begin", "commit"]);
  });
});

describe("new contours under a mirror", () => {
  it("writes the mirror out before a primitive is added", () => {
    const { doc, shape } = setup();
    doc.update((d) => {
      const s = d.templates[0]!.shape;
      if (s.kind === "custom") s.mirror = "x";
    });
    addPrimitive(doc, "t", {
      kind: "rect",
      from: { x: 1, y: 1 },
      to: { x: 3, y: 3 },
      square: false,
      sides: 6,
    });
    expect(shape().mirror).toBe("none");
    expect(shape().contours.at(-1)!.points).toHaveLength(4);
  });
});
