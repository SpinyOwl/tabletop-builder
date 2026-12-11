import { beforeAll, describe, expect, it } from "vitest";
import { createProject, createTemplate, pathToCustomShape, type Project } from "@ttb/core";
import { produce } from "immer";
import type { ShapeDocument } from "./shapeDrag";
import { changeMirror, combineContours, pickedContours } from "./shapeOps";

/** jsdom has no 2D canvas; paper.js only needs one to exist. */
beforeAll(() => {
  const context = new Proxy(
    {},
    {
      get: (_target, key) =>
        key === "getImageData" ? () => ({ data: new Uint8ClampedArray(4) }) : () => undefined,
    },
  );
  HTMLCanvasElement.prototype.getContext = (() => context) as never;
});

function setup(d: string) {
  const template = createTemplate("token", { id: "t", width: 20, height: 10 });
  template.shape = pathToCustomShape(d)!;
  let project: Project = { ...createProject("P"), templates: [template] };
  const doc: ShapeDocument = {
    begin: () => undefined,
    commit: () => undefined,
    update: (recipe) => void (project = produce(project, recipe)),
  };
  const current = () => project.templates[0]!;
  const shape = () => {
    const s = current().shape;
    if (s.kind !== "custom") throw new Error("not custom");
    return s;
  };
  return { doc, current, shape };
}

describe("shape operations", () => {
  it("lists the contours of the picked points once, in order", () => {
    const refs = [2, 0, 2].map((contour) => ({ contour, index: 0 }));
    expect(pickedContours(refs)).toEqual([0, 2]);
  });

  it("unites two overlapping squares into one contour and fits the box", async () => {
    const { doc, current, shape } = setup("M0 0H10V10H0Z M5 0H20V10H5Z");
    expect(await combineContours(doc, current(), { op: "unite", contours: [0, 1] })).toBe(true);
    expect(shape().contours).toHaveLength(1);
    expect(current()).toMatchObject({ width: 20, height: 10 });
  });

  it("cuts the second contour out of the first", async () => {
    const { doc, current } = setup("M0 0H20V10H0Z M10 0H30V10H10Z");
    await combineContours(doc, current(), { op: "subtract", contours: [0, 1] });
    expect(current().width).toBe(10);
  });

  it("turns a mirror on by keeping the left half, and off by writing it out", async () => {
    const { doc, current, shape } = setup("M0 0H20V10H0Z");
    expect(await changeMirror(doc, current(), "x")).toBe(true);
    expect(shape().mirror).toBe("x");
    expect(shape().contours[0]!.points.every((p) => p.x <= 10)).toBe(true);
    expect(current()).toMatchObject({ width: 20, height: 10 });
    await changeMirror(doc, current(), "none");
    expect(shape().mirror).toBe("none");
    // The axis points stay, as midpoints of the top and bottom sides.
    expect(shape().contours[0]!.points).toHaveLength(6);
    expect(current()).toMatchObject({ width: 20, height: 10 });
  });

  it("refuses a mirror when a contour does not cross the axis", async () => {
    const { doc, current, shape } = setup("M0 0H20V10H0Z M1 1H4V4H1Z");
    expect(await changeMirror(doc, current(), "x")).toBe(false);
    expect(shape().mirror).toBe("none");
  });
});
