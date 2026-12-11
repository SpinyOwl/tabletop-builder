import { shapeIssues, type Project, type ShapeIssue, type Template } from "@ttb/core";
import type { I18n } from "../i18n/context";
import type { MessageKey } from "../i18n/messages";
import type { Problem } from "./problemText";

const TEXT: Record<ShapeIssue["kind"], MessageKey> = {
  noArea: "problems.shapeNoArea",
  selfCrossing: "problems.shapeSelfCrossing",
  radiusTooLarge: "problems.shapeRadiusTooLarge",
  safeAreaEmpty: "problems.shapeSafeAreaEmpty",
  asymmetricBack: "problems.shapeAsymmetricBack",
};

/** One outline problem in words, with the contour and point numbered as the Shape mode lists them. */
export function shapeIssueText(template: Template, issue: ShapeIssue, t: I18n["t"]): string {
  const contour = "contour" in issue ? issue.contour + 1 : 0;
  const point = "point" in issue ? issue.point + 1 : 0;
  return t(TEXT[issue.kind], { template: template.name, contour, point });
}

/** Outline problems of every template; a click opens the template. */
export function shapeProblems(project: Project, t: I18n["t"]): Problem[] {
  return project.templates.flatMap((template) =>
    shapeIssues(template).map((issue) => ({
      text: shapeIssueText(template, issue, t),
      target: { kind: "template" as const, id: template.id },
    })),
  );
}
