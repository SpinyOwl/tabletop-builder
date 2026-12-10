import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { cloneJson, diffPatches, withPatches } from "./patches";

describe("diffPatches", () => {
  it("records only the changed leaves and round-trips through withPatches", () => {
    const template = createProject("Spells", "deck").components[0]!;
    const edited = cloneJson(template);
    const [first, second] = edited.face.children;
    first!.transform.x += 2;
    if ("style" in second!) second.style.fill = "#ff0000";
    const patches = diffPatches(template, edited);
    expect(patches).toEqual({
      [first!.id]: { "transform.x": template.face.children[0]!.transform.x + 2 },
      [second!.id]: { "style.fill": "#ff0000" },
    });
    expect(withPatches(template, patches)).toEqual(edited);
    expect(diffPatches(template, cloneJson(template))).toEqual({});
  });
});
