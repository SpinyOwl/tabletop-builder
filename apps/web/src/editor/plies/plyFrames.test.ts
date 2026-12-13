import { describe, expect, it } from "vitest";
import { addPly, createGroup, createNode, createTemplate, plyStack } from "@ttb/core";
import {
  activePlyOf,
  frameIds,
  insertionParent,
  topElements,
  undrawnLayerGroups,
} from "./plyFrames";

function layered() {
  const a = createNode({ type: "rect", id: "a", w: 1, h: 1 });
  const t = createTemplate("card", { face: createGroup([a]) });
  const top = addPly(t, { name: "Top" });
  return { t, top, base: plyStack(t)[0]!.ply.id };
}

describe("layer frames", () => {
  it("treats layer groups as frames and lists their children as elements", () => {
    const { t } = layered();
    const groups = plyStack(t).map((l) => l.group.id);
    expect(frameIds(t, "face", t.face)).toEqual(new Set([t.face.id, ...groups]));
    expect(topElements(t, "face", t.face).map((n) => n.id)).toEqual(["a"]);
    expect(frameIds(t, "back", t.face)).toEqual(new Set([t.face.id]));
  });

  it("picks the chosen layer, else the top one, for new elements", () => {
    const { t, top, base } = layered();
    expect(activePlyOf(t, null)).toBe(top);
    expect(activePlyOf(t, "gone")).toBe(top);
    expect(insertionParent(t, "face", t.face, base)).toBe(plyStack(t)[0]!.group);
    expect(insertionParent(t, "back", t.face, base)).toBe(t.face);
  });

  it("knows which layers the canvas leaves out, so they can't be picked", () => {
    const { t, top, base } = layered();
    const [baseGroup = "", topGroup = ""] = plyStack(t).map((l) => l.group.id);
    const view = { active: null, hidden: [base], solo: false };
    expect(undrawnLayerGroups(t, "face", view)).toEqual(new Set([baseGroup]));
    expect(topElements(t, "face", t.face, new Set([baseGroup]))).toEqual([]);
    const solo = { active: base, hidden: [], solo: true };
    expect(undrawnLayerGroups(t, "face", solo)).toEqual(new Set([topGroup]));
    expect(undrawnLayerGroups(t, "back", { ...view, hidden: [top] })).toEqual(new Set());
  });

  it("leaves an unlayered template as it is", () => {
    const t = createTemplate("card");
    expect(activePlyOf(t, null)).toBeUndefined();
    expect(insertionParent(t, "face", t.face, null)).toBe(t.face);
  });
});
