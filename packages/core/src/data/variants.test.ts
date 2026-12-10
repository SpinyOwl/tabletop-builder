import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { withPatches } from "./patches";
import { addVariant, resolveComponent } from "./variants";

function setup() {
  const project = createProject("Spells", "deck");
  const base = project.components[0]!;
  const nodeId = base.face.children[0]!.id;
  return { project, base, nodeId };
}

describe("withPatches", () => {
  it("patches nested paths on a copy and skips unknown nodes", () => {
    const { base, nodeId } = setup();
    const out = withPatches(base, { [nodeId]: { "style.opacity": 0.5 }, missing: { x: 1 } });
    expect((out.face.children[0] as { style: { opacity: number } }).style.opacity).toBe(0.5);
    expect(out).not.toBe(base);
    expect(withPatches(base, {})).toBe(base);
  });
});

describe("resolveComponent", () => {
  it("builds a variant chain from its bases", () => {
    const { project, base, nodeId } = setup();
    const mid = {
      ...base,
      id: "c_mid",
      name: "Mid",
      extends: base.id,
      patches: { [nodeId]: { name: "A", x: 1 } },
    };
    const top = {
      ...base,
      id: "c_top",
      name: "Top",
      extends: "Mid",
      patches: { [nodeId]: { name: "B" } },
    };
    project.components.push(mid, top);
    const out = resolveComponent(project, top);
    expect(out).toMatchObject({ id: "c_top", name: "Top" });
    expect(out.face.children[0]).toMatchObject({ name: "B", x: 1 });
  });

  it("stops at a missing base or a cycle", () => {
    const { project, base } = setup();
    const lone = { ...base, id: "c_lone", extends: "gone" };
    expect(resolveComponent(project, lone)).toBe(lone);
    const a = { ...base, id: "a", name: "a", extends: "b" };
    const b = { ...base, id: "b", name: "b", extends: "a" };
    project.components.push(a, b);
    expect(resolveComponent(project, a).id).toBe("a");
  });
});

describe("addVariant", () => {
  it("adds an empty variant after its base that resolves to the base", () => {
    const { project, base } = setup();
    const variant = addVariant(project, base.id, "Rare")!;
    const again = addVariant(project, base.id, "Rare")!;
    expect(project.components.map((c) => c.id)).toEqual([base.id, again.id, variant.id]);
    expect(again.name).toBe("Rare 2");
    expect(variant).toMatchObject({ extends: base.id, patches: {} });
    expect(resolveComponent(project, variant).face).toEqual(base.face);
    expect(addVariant(project, "nope", "X")).toBeUndefined();
  });
});
