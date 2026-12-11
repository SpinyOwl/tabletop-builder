import {
  findNode,
  mechanicsIssues,
  type Template,
  type MechanicsIssue,
  type Project,
} from "@ttb/core";
import type { I18n } from "../i18n/context";
import type { MessageKey } from "../i18n/messages";
import type { Problem } from "./problemText";

const TEXT: Record<MechanicsIssue["kind"], MessageKey> = {
  missingPartNode: "problems.partNodeMissing",
  jointWithoutPart: "problems.jointWithoutPart",
  partWithoutJoint: "problems.partWithoutJoint",
  pivotOutsidePart: "problems.pivotOutsidePart",
  windowOverNothing: "problems.windowOverNothing",
};

/** Names the issue's part and layer the way the parts panel and layers show them. */
function names(template: Template, issue: MechanicsIssue) {
  const joint = "joint" in issue ? template.joints.find((j) => j.id === issue.joint) : undefined;
  const partId = "part" in issue ? issue.part : joint?.part;
  const part = template.parts.find((p) => p.id === partId)?.name ?? partId ?? "";
  const nodeId = "node" in issue ? issue.node : "";
  const layer = (nodeId && findNode(template.face, nodeId)?.name) || nodeId;
  return { template: template.name, part, layer };
}

/** Moving-part problems of every template; a click opens the template. */
export function mechanicsProblems(project: Project, t: I18n["t"]): Problem[] {
  return project.templates.flatMap((template) =>
    mechanicsIssues(template).map((issue) => ({
      text: t(TEXT[issue.kind], names(template, issue)),
      target: { kind: "template" as const, id: template.id },
    })),
  );
}
