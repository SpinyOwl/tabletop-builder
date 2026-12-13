import { describe, expect, it } from "vitest";
import { createGroup, createNode, createTemplate } from "../model/factory";
import { PartSchema, TemplateSchema } from "../model/template";
import type { Template } from "../model/template";
import {
  addPly,
  ensureLayered,
  moveToNewPly,
  moveToPly,
  movePly,
  PlyEditError,
  removePly,
  updatePly,
} from "./edit";
import { plyIssues } from "./issues";
import { backPly, bottomPly, isLayered, plyOf, plyStack } from "./stack";

const at = (x: number, y: number) => ({ x, y, rotate: 0, scaleX: 1, scaleY: 1 });

function card(): Template {
  const title = createNode({ type: "rect", id: "title", w: 20, h: 5, transform: at(5, 5) });
  const art = createNode({ type: "rect", id: "art", w: 50, h: 40, transform: at(6, 20) });
  return createTemplate("card", { face: createGroup([art, title]) });
}

const names = (t: Template) => plyStack(t).map((l) => l.ply.name);

describe("physical layers", () => {
  it("leaves a plain card unlayered and parses old templates without plies", () => {
    const t = card();
    expect(isLayered(t)).toBe(false);
    expect(plyOf(t, "title")).toBeUndefined();
    const parsed = TemplateSchema.parse(JSON.parse(JSON.stringify({ ...t, plies: undefined })));
    expect(parsed.plies).toEqual([]);
  });

  it("wraps all elements into a base layer on the first new layer", () => {
    const t = card();
    const top = addPly(t, { name: "Top" });
    expect(names(t)).toEqual(["Base", "Top"]);
    expect(plyOf(t, "art")?.name).toBe("Base");
    expect(bottomPly(t)?.name).toBe("Base");
    expect(t.plies.find((p) => p.id === top)?.thickness).toBe(0.3);
    expect(t.face.children).toHaveLength(2);
  });

  it("places a layer above or below a neighbour and keeps names unique", () => {
    const t = card();
    ensureLayered(t);
    const base = t.plies[0]!.id;
    addPly(t, { name: "Slider", next: base, side: "below" });
    addPly(t, { name: "Slider", next: base, side: "above" });
    expect(names(t)).toEqual(["Slider", "Base", "Slider 2"]);
  });

  it("moves elements between layers keeping their place on the card", () => {
    const t = card();
    ensureLayered(t);
    const top = addPly(t, { name: "Top" });
    const inner = createNode({ type: "ellipse", id: "gem", w: 4, h: 4, transform: at(2, 3) });
    const box = createGroup([inner], "Box");
    box.transform = at(10, 10);
    plyStack(t)[0]!.group.children.push(box);
    moveToPly(t, ["gem", "title"], top);
    expect(plyOf(t, "gem")?.id).toBe(top);
    const gem = plyStack(t)[1]!.group.children[0]!;
    expect(gem.transform).toMatchObject({ x: 12, y: 13 });
  });

  it("puts a selection on a new layer above its own", () => {
    const t = card();
    const id = moveToNewPly(t, ["title"], { name: "Frame" });
    expect(names(t)).toEqual(["Base", "Frame"]);
    expect(plyOf(t, "title")?.id).toBe(id);
  });

  it("reorders layers by one step only", () => {
    const t = card();
    const top = addPly(t, { name: "Top" });
    expect(movePly(t, top, -1)).toBe(true);
    expect(names(t)).toEqual(["Top", "Base"]);
    expect(movePly(t, top, -1)).toBe(false);
    expect(movePly(t, top, 2)).toBe(false);
  });

  it("deletes a layer moving its elements down, or dropping them with their parts", () => {
    const t = card();
    const top = moveToNewPly(t, ["title"], { name: "Top" });
    removePly(t, top);
    expect(names(t)).toEqual(["Base"]);
    expect(plyOf(t, "title")?.name).toBe("Base");
    expect(() => removePly(t, t.plies[0]!.id)).toThrow(PlyEditError);

    const u = card();
    const dial = moveToNewPly(u, ["art"], { name: "Dial", side: "below" });
    u.parts.push(PartSchema.parse({ id: "p", name: "Dial", nodes: ["art"] }));
    u.joints.push({
      type: "rotate",
      id: "j",
      part: "p",
      pivot: { x: 0, y: 0 },
      fastener: { kind: "brad" },
    });
    removePly(u, dial, true);
    expect(u.parts).toEqual([]);
    expect(u.joints).toEqual([]);
  });

  it("gives elements of a removed bottom layer to the layer above", () => {
    const t = card();
    const under = moveToNewPly(t, ["art"], { name: "Under", side: "below" });
    removePly(t, under);
    expect(plyOf(t, "art")?.name).toBe("Base");
  });

  it("resets thickness with the material and renames the group", () => {
    const t = card();
    const top = addPly(t, { name: "Top" });
    updatePly(t, top, { material: "board" });
    expect(t.plies.find((p) => p.id === top)?.thickness).toBe(1.5);
    updatePly(t, top, { name: "Frame", material: "foam", thickness: 2 });
    expect(t.plies.find((p) => p.id === top)?.thickness).toBe(2);
    expect(plyStack(t)[1]!.group.name).toBe("Frame");
  });

  it("passes the back up past an unprinted spacer", () => {
    const t = card();
    const spacer = addPly(t, { name: "Spacer", next: undefined });
    movePly(t, spacer, -1);
    updatePly(t, spacer, { print: "none" });
    expect(bottomPly(t)?.id).toBe(spacer);
    expect(backPly(t)?.name).toBe("Base");
  });

  it("reports stray elements, empty layers and parts split across layers", () => {
    const t = card();
    const top = moveToNewPly(t, ["title"], { name: "Top" });
    t.parts.push(PartSchema.parse({ id: "p", name: "Two", nodes: ["title", "art"] }));
    t.face.children.push(createNode({ type: "rect", id: "loose", w: 1, h: 1 }));
    addPly(t, { name: "Empty", next: top });
    const kinds = plyIssues(t).map((i) => i.kind);
    expect(kinds).toEqual(["strayElement", "emptyPly", "partAcrossPlies"]);
    expect(plyIssues(card())).toEqual([]);
  });

  it("warns when the back would be printed on clear film", () => {
    const t = card();
    ensureLayered(t);
    updatePly(t, t.plies[0]!.id, { material: "film" });
    t.back = createGroup([createNode({ type: "rect", w: 1, h: 1 })]);
    expect(plyIssues(t).map((i) => i.kind)).toEqual(["backOnFilm"]);
  });
});

describe("moving elements between layers", () => {
  it("keeps elements in place when the layers they leave or join are offset", () => {
    const t = card();
    const top = addPly(t, { name: "Top" });
    const [base, upper] = plyStack(t);
    upper!.group.transform.x = 4;
    moveToPly(t, ["title"], top);
    expect(upper!.group.children[0]!.transform).toMatchObject({ x: 1, y: 5 });
    base!.group.transform.y = 2;
    removePly(t, base!.ply.id);
    expect(upper!.group.children.find((n) => n.id === "art")!.transform).toMatchObject({
      x: 2,
      y: 22,
    });
  });

  it("names the base layer of an unlayered template as asked", () => {
    const t = card();
    moveToNewPly(t, ["title"], { name: "Рамка" }, "Основа");
    expect(names(t)).toEqual(["Основа", "Рамка"]);
  });
});
