import { describe, expect, it } from "vitest";
import { clearJoint, createNode, createProject } from "@ttb/core";
import { mechanicsProblems } from "./mechanicsProblems";

const t = (key: string, vars?: Record<string, string | number>) =>
  `${key} ${JSON.stringify(vars ?? {})}`;

describe("mechanics problems", () => {
  it("has none for a well-rigged card", () => {
    expect(mechanicsProblems(createProject("Heroes", "dial"), t)).toEqual([]);
  });

  it("names a still part and an empty window, and opens the component", () => {
    const project = createProject("Heroes", "dial");
    const card = project.components[0]!;
    clearJoint(card, card.parts[0]!.id);
    const hole = createNode({ type: "rect", name: "Peek", w: 5, h: 5 });
    hole.transform.x = 1;
    hole.transform.y = 80;
    const back = createNode({
      type: "rect",
      name: "Plate",
      w: 20,
      h: 20,
      mask: hole.id,
      maskMode: "subtract",
    });
    card.face.children.push(hole, back);

    const problems = mechanicsProblems(project, t);
    expect(problems.map((p) => p.text)).toEqual([
      'problems.partWithoutJoint {"component":"Hero","part":"Health dial","layer":""}',
      'problems.windowOverNothing {"component":"Hero","part":"","layer":"Peek"}',
    ]);
    expect(problems[0]!.target).toEqual({ kind: "component", id: card.id });
  });
});
