import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { ProjectSchema } from "../model/project";
import { mechanicsIssues } from "../mechanics/issues";
import { startValue } from "../mechanics/start";

describe("hero with a dial sample", () => {
  it("is a valid project: a rigged hero card in a deck of three heroes", () => {
    const project = createProject("Heroes", "dial");
    expect(() => ProjectSchema.parse(project)).not.toThrow();
    const [card] = project.components;
    expect(card!.parts).toHaveLength(1);
    expect(card!.joints[0]).toMatchObject({ type: "rotate", start: "{{Health}}", steps: 12 });
    expect(mechanicsIssues(card!)).toEqual([]);
    expect(project.decks).toMatchObject([{ template: card!.id, name: "Heroes" }]);
    expect(project.tables[0]!.rows).toHaveLength(3);
  });

  it("starts each hero's dial at their health", () => {
    const project = createProject("Heroes", "dial");
    const joint = project.components[0]!.joints[0]!;
    const table = project.tables[0]!;
    const req = { locale: "en", fallback: "en" };
    const healths = table.rows.map((row, i) =>
      startValue(joint, { project, table, row, index: i + 1, copy: 1, total: 3, date: "", req }),
    );
    expect(healths).toEqual([9, 6, 4]);
  });
});
