import { toCustomShape, type CustomShape, type Project, type Template } from "@ttb/core";
import { getTemplate } from "../commands";

/** The template's outline as editable points; a preset is shown as its points until first edited. */
export function editableShape(template: Template): CustomShape {
  return template.shape.kind === "custom" ? template.shape : toCustomShape(template);
}

/**
 * The stored template's custom shape inside a draft, converting a preset on the
 * first edit (its corner radius moves into the points).
 */
export function draftShape(draft: Project, templateId: string): CustomShape {
  const template = getTemplate(draft, templateId)!;
  if (template.shape.kind !== "custom") {
    template.shape = toCustomShape(template);
    template.radius = 0;
  }
  return template.shape as CustomShape;
}
