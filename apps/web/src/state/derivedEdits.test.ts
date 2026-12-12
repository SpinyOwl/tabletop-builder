import { describe, expect, it } from "vitest";
import { applyPatches, enablePatches, produceWithPatches } from "immer";
import {
  createGroup,
  createOutlineLayer,
  createProject,
  outlinePath,
  type Project,
} from "@ttb/core";
import { withDerivedEdits } from "./derivedEdits";

enablePatches();

function projectWithOutline(): Project {
  const project = createProject("P", "deck");
  const template = project.templates[0]!;
  template.face = createGroup([...template.face.children, createOutlineLayer("Ring", -2)]);
  return project;
}

const ringOf = (p: Project) => p.templates[0]!.face.children.at(-1) as { d: string };

describe("derived edits", () => {
  it("moves outline layers with a size change, undone in the same step", () => {
    const before = projectWithOutline();
    const [project, patches, inverse] = produceWithPatches(before, (d) => {
      d.templates[0]!.width = 70;
    });
    const edit = withDerivedEdits(before, { project, patches, inverse });
    expect(ringOf(edit.project).d).toBe(outlinePath(edit.project.templates[0]!, -2));
    const undone = applyPatches(edit.project, edit.inverse);
    expect(undone.templates[0]!.width).toBe(before.templates[0]!.width);
    expect(ringOf(undone).d).toBe(ringOf(before).d);
  });

  it("leaves an edit that touches no template as it is", () => {
    const before = projectWithOutline();
    const [project, patches, inverse] = produceWithPatches(before, (d) => void (d.name = "Q"));
    const edit = { project, patches, inverse };
    expect(withDerivedEdits(before, edit)).toBe(edit);
  });
});
