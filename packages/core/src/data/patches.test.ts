import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { outlinePath } from "../outline";
import { createOutlineLayer, syncOutlineLayers } from "../shape/outlineLayers";
import { cloneJson, diffPatches, withPatches } from "./patches";

describe("diffPatches", () => {
  it("records only the changed leaves and round-trips through withPatches", () => {
    const template = createProject("Spells", "deck").templates[0]!;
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

describe("withPatches", () => {
  it("re-derives an outline layer whose offset a variant or card changed", () => {
    const template = createProject("Spells", "deck").templates[0]!;
    const ring = createOutlineLayer("Ring", -2);
    template.face.children.push(ring);
    syncOutlineLayers(template);
    const patched = withPatches(template, { [ring.id]: { "outline.offset": -4 } });
    const derived = patched.face.children.at(-1)!;
    expect(derived.type === "path" && derived.d).toBe(outlinePath(template, -4));
  });
});
