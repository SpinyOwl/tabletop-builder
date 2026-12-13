import {
  fitTemplateToShape,
  toCustomShape,
  type CustomShape,
  type Ply,
  type Point,
  type Project,
  type Template,
} from "@ttb/core";
import { getTemplate } from "../commands";
import { useShapeEditor } from "./shapeStore";

/** The layer whose own outline the Shape mode edits, if any. */
function editedPly(template: Template): Ply | undefined {
  const id = useShapeEditor.getState().ply;
  return id ? template.plies.find((p) => p.id === id) : undefined;
}

/**
 * The edited outline as editable points: the template's, or the edited
 * layer's own (the template's until it has one). A preset shows as its
 * points until first edited.
 */
export function editableShape(template: Template): CustomShape {
  const shape = editedPly(template)?.shape ?? template.shape;
  return shape.kind === "custom" ? shape : toCustomShape({ ...template, shape });
}

/**
 * The edited custom shape inside a draft, converting a preset on the first
 * edit (a template's corner radius moves into the points).
 */
export function draftShape(draft: Project, templateId: string): CustomShape {
  const template = getTemplate(draft, templateId)!;
  const ply = editedPly(template);
  if (ply) {
    if (ply.shape?.kind !== "custom")
      ply.shape = toCustomShape({ ...template, shape: ply.shape ?? template.shape });
    return ply.shape as CustomShape;
  }
  if (template.shape.kind !== "custom") {
    template.shape = toCustomShape(template);
    template.radius = 0;
  }
  return template.shape as CustomShape;
}

/**
 * After an edit of the template's outline the trim box follows its bounds;
 * a layer's own outline may stick out of the card, so nothing moves then.
 * Returns how far the outline moved in trim coordinates.
 */
export function fitShapeBox(template: Template): Point {
  return editedPly(template) ? { x: 0, y: 0 } : fitTemplateToShape(template);
}
