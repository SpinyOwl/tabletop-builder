import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import type { Component } from "../model/component";
import type { GroupNode, Node } from "../model/node";
import { cloneJson, diffPatches, withPatches } from "./patches";

const template = (): Component => createProject("Spells", "deck").components[0]!;
const ids = (g: GroupNode) => g.children.map((n) => n.id);
const rect = (id: string): Node =>
  ({
    id,
    type: "rect",
    name: id,
    w: 5,
    h: 5,
    transform: { x: 1, y: 1, rotate: 0 },
    style: {},
  }) as unknown as Node;

function roundTrip(edit: (c: Component) => void) {
  const base = template();
  const edited = cloneJson(base);
  edit(edited);
  const patches = diffPatches(base, edited);
  return { base, edited, patches, rebuilt: withPatches(base, patches) };
}

describe("structural patches", () => {
  it("adds a layer after its sibling and leaves the neighbours unmoved", () => {
    const { base, edited, patches, rebuilt } = roundTrip((c) =>
      c.face.children.splice(1, 0, rect("n_new")),
    );
    const first = base.face.children[0]!.id;
    expect(Object.keys(patches)).toEqual(["n_new"]);
    expect(patches.n_new!.$at).toEqual({ parent: base.face.id, after: first });
    expect(ids(rebuilt.face)).toEqual(ids(edited.face));
  });

  it("deletes and reorders layers", () => {
    const { patches, edited, rebuilt } = roundTrip((c) => {
      const [a, b, ...rest] = c.face.children;
      c.face.children = [...rest, b!];
      void a;
    });
    expect(Object.values(patches).some((p) => p.$deleted === true)).toBe(true);
    expect(ids(rebuilt.face)).toEqual(ids(edited.face));
  });

  it("stores an added group once, with its children inside", () => {
    const group = {
      ...rect("g_new"),
      type: "group",
      children: [rect("n_inner")],
    } as unknown as Node;
    const { patches, rebuilt, edited } = roundTrip((c) => c.face.children.push(group));
    expect(Object.keys(patches)).toEqual(["g_new"]);
    expect(ids(rebuilt.face)).toEqual(ids(edited.face));
    expect(rebuilt.face.children.at(-1)).toMatchObject({ children: [{ id: "n_inner" }] });
  });

  it("puts an added layer at the end when its sibling left the base", () => {
    const base = template();
    const anchor = base.face.children[0]!.id;
    const patches = {
      n_new: { $node: rect("n_new"), $at: { parent: base.face.id, after: anchor } },
    };
    const changedBase = cloneJson(base);
    changedBase.face.children.shift();
    expect(ids(withPatches(changedBase, patches).face).at(-1)).toBe("n_new");
  });

  it("places layers that follow other added layers", () => {
    const { patches, rebuilt, edited } = roundTrip((c) =>
      c.face.children.unshift(rect("n_a"), rect("n_b")),
    );
    expect(patches.n_b!.$at).toMatchObject({ after: "n_a" });
    expect(ids(rebuilt.face)).toEqual(ids(edited.face));
  });

  it("skips an invalid added node and never writes $ keys onto nodes", () => {
    const base = template();
    const first = base.face.children[0]!;
    const out = withPatches(base, {
      n_bad: { $node: { type: "nope" }, $at: { parent: base.face.id, after: null } },
      [first.id]: { $at: { parent: base.face.id, after: null } },
    });
    expect(ids(out.face)).toEqual(ids(base.face));
    expect(out.face.children[0]).not.toHaveProperty("$at");
  });
});
