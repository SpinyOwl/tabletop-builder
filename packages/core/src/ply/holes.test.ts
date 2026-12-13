import { describe, expect, it } from "vitest";
import { createGroup, createNode, createTemplate } from "../model/factory";
import { makePart } from "../mechanics/edit";
import { holeIssues, holeOutline, holesByPiece, pieceRoots } from "./holes";
import { moveToNewPly } from "./edit";

const at = (x: number, y: number) => ({ x, y, rotate: 0, scaleX: 1, scaleY: 1 });
const hole = (id: string, x = 5, y = 5) =>
  createNode({ type: "hole", id, w: 10, h: 6, transform: at(x, y) });
const rect = (id: string) => createNode({ type: "rect", id, w: 20, h: 20 });

describe("holes", () => {
  it("draw their outline from their shape", () => {
    expect(holeOutline(hole("h"))).toBe("M0 0L10 0L10 6L0 6Z");
    const round = createNode({ type: "hole", w: 4, h: 4, shape: { kind: "ellipse" } });
    expect(holeOutline(round)).toContain("A");
  });

  it("belong to the face of an unlayered template", () => {
    const t = createTemplate("card", { face: createGroup([rect("a"), hole("h")]) });
    expect([...pieceRoots(t)]).toEqual([t.face.id]);
    expect(
      holesByPiece(t)
        .get(t.face.id)
        ?.map((n) => n.id),
    ).toEqual(["h"]);
  });

  it("belong to their layer, or to the moving part they sit in", () => {
    const disc = createGroup([rect("d"), hole("inDisc")], "Disc");
    const t = createTemplate("card", { face: createGroup([rect("b"), disc, hole("h")]) });
    makePart(t, [disc.id], "Dial");
    const below = moveToNewPly(t, ["b"], { name: "Bottom", side: "below" });
    const top = t.plies.find((p) => p.id !== below)!.node;
    const byPiece = holesByPiece(t);
    expect(byPiece.get(top)?.map((n) => n.id)).toEqual(["h"]);
    expect(byPiece.get(disc.id)?.map((n) => n.id)).toEqual(["inDisc"]);
  });

  it("are reported outside the trim and in the bottom layer", () => {
    const t = createTemplate("card", { face: createGroup([hole("out", 60, 2), rect("top")]) });
    expect(holeIssues(t)).toEqual([{ kind: "holeOutside", node: "out" }]);
    moveToNewPly(t, ["top"], { name: "Top", side: "above" });
    expect(holeIssues(t)).toContainEqual({ kind: "holeThroughCard", node: "out" });
  });
});
