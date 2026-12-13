import { findNode, plyIssues, type PlyIssue, type Project, type Template } from "@ttb/core";
import type { I18n } from "../i18n/context";
import type { MessageKey } from "../i18n/messages";
import type { Problem } from "./problemText";

const TEXT: Record<PlyIssue["kind"], MessageKey> = {
  strayElement: "problems.plyStrayElement",
  plyWithoutGroup: "problems.plyWithoutGroup",
  emptyPly: "problems.plyEmpty",
  partAcrossPlies: "problems.plyPartAcross",
  backOnFilm: "problems.plyBackOnFilm",
};

/** The name of what an issue is about: an element, a layer or a part. */
function subjectName(template: Template, issue: PlyIssue): string {
  if (issue.kind === "strayElement") {
    const node = findNode(template.face, issue.node);
    return node?.name ?? node?.type ?? issue.node;
  }
  if (issue.kind === "partAcrossPlies")
    return template.parts.find((p) => p.id === issue.part)?.name ?? issue.part;
  return template.plies.find((p) => p.id === issue.ply)?.name ?? issue.ply;
}

/** Physical layer problems of every template; a click opens the template. */
export function plyProblems(project: Project, t: I18n["t"]): Problem[] {
  return project.templates.flatMap((template) =>
    plyIssues(template).map((issue) => ({
      text: t(TEXT[issue.kind], { template: template.name, name: subjectName(template, issue) }),
      target: { kind: "template" as const, id: template.id },
    })),
  );
}
