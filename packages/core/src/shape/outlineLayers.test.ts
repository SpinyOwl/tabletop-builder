import { describe, expect, it } from "vitest";
import { createGroup, createTemplate } from "../model/factory";
import { outlinePath } from "../outline";
import { createOutlineLayer, syncOutlineLayers } from "./outlineLayers";

describe("outline layers", () => {
  it("follows the template outline as shape and size change", () => {
    const layer = createOutlineLayer("Ring", -2);
    const template = createTemplate("token", { width: 30, height: 30, face: createGroup([layer]) });
    template.shape = { kind: "ellipse" };
    syncOutlineLayers(template);
    const path = () => (template.face.children[0] as typeof layer).d;
    expect(path()).toBe(outlinePath(template, -2));
    template.shape = { kind: "hex", orientation: "pointy" };
    template.width = 26;
    syncOutlineLayers(template);
    expect(path()).toBe(outlinePath(template, -2));
  });

  it("syncs outline layers on the back too", () => {
    const back = createGroup([createOutlineLayer("Back ring", 1)]);
    const template = createTemplate("card", { width: 63, height: 88, back });
    syncOutlineLayers(template);
    const ring = template.back!.children[0]!;
    expect(ring.type === "path" && ring.d).toBe(outlinePath(template, 1));
  });
});
