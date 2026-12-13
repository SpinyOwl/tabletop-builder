import { afterEach, describe, expect, it } from "vitest";
import { addPly, createProject, updatePly } from "@ttb/core";
import { draftShape, editableShape, fitShapeBox } from "./editableShape";
import { useShapeEditor } from "./shapeStore";

afterEach(() => useShapeEditor.getState().reset());

function layered() {
  const project = createProject("Deck", "deck");
  const template = project.templates[0]!;
  const ply = addPly(template, { name: "Slider" });
  return { project, template, ply };
}

describe("the Shape mode's target", () => {
  it("edits the template's outline by default", () => {
    const { project, template } = layered();
    const shape = draftShape(project, template.id);
    expect(template.shape).toBe(shape);
  });

  it("edits a layer's own outline without touching the template or its box", () => {
    const { project, template, ply } = layered();
    useShapeEditor.getState().setActive(true, ply);
    const before = structuredClone(template.shape);
    const shape = draftShape(project, template.id);
    const own = template.plies.find((p) => p.id === ply)!;
    expect(own.shape).toBe(shape);
    expect(template.shape).toEqual(before);
    shape.contours[0]!.points[0]!.x -= 20;
    expect(fitShapeBox(template)).toEqual({ x: 0, y: 0 });
    expect(template.width).toBe(63);
    expect(editableShape(template)).toBe(own.shape);
  });

  it("forgets the layer when the mode closes", () => {
    const { template, ply } = layered();
    updatePly(template, ply, { shape: { kind: "ellipse" } });
    useShapeEditor.getState().setActive(true, ply);
    expect(editableShape(template).contours[0]!.points.length).toBeGreaterThan(3);
    useShapeEditor.getState().setActive(false);
    expect(useShapeEditor.getState().ply).toBeNull();
  });
});
