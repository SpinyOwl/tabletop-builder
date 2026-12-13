import { describe, expect, it } from "vitest";
import { addPly, createNode, createProject, moveToNewPly } from "@ttb/core";
import { plyProblems } from "./plyProblems";

const t = (key: string, vars?: Record<string, string | number>) =>
  `${key} ${JSON.stringify(vars ?? {})}`;

describe("layer problems", () => {
  it("has none for unlayered templates", () => {
    expect(plyProblems(createProject("Heroes", "dial"), t)).toEqual([]);
  });

  it("names a stray element and an empty layer, and opens the template", () => {
    const project = createProject("Deck", "deck");
    const card = project.templates[0]!;
    const first = card.face.children[0]!.id;
    moveToNewPly(card, [first], { name: "Top" });
    addPly(card, { name: "Spare" });
    card.face.children.push(createNode({ type: "rect", name: "Loose", w: 1, h: 1 }));
    const problems = plyProblems(project, t);
    expect(problems.map((p) => p.text)).toEqual([
      `problems.plyStrayElement {"template":"${card.name}","name":"Loose"}`,
      `problems.plyEmpty {"template":"${card.name}","name":"Spare"}`,
    ]);
    expect(problems[0]!.target).toEqual({ kind: "template", id: card.id });
  });

  it("names a hole past the card's edge, also on an unlayered card", () => {
    const project = createProject("Deck", "deck");
    const card = project.templates[0]!;
    const at = { x: card.width - 2, y: 1, rotate: 0, scaleX: 1, scaleY: 1 };
    card.face.children.push(createNode({ type: "hole", name: "Slot", w: 5, h: 5, transform: at }));
    expect(plyProblems(project, t).map((p) => p.text)).toEqual([
      `problems.holeOutside {"template":"${card.name}","name":"Slot"}`,
    ]);
  });
});
