import {
  findNode,
  mechanicsIssues,
  type Component,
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
function names(component: Component, issue: MechanicsIssue) {
  const joint = "joint" in issue ? component.joints.find((j) => j.id === issue.joint) : undefined;
  const partId = "part" in issue ? issue.part : joint?.part;
  const part = component.parts.find((p) => p.id === partId)?.name ?? partId ?? "";
  const nodeId = "node" in issue ? issue.node : "";
  const layer = (nodeId && findNode(component.face, nodeId)?.name) || nodeId;
  return { component: component.name, part, layer };
}

/** Moving-part problems of every component; a click opens the component. */
export function mechanicsProblems(project: Project, t: I18n["t"]): Problem[] {
  return project.components.flatMap((component) =>
    mechanicsIssues(component).map((issue) => ({
      text: t(TEXT[issue.kind], names(component, issue)),
      target: { kind: "component" as const, id: component.id },
    })),
  );
}
