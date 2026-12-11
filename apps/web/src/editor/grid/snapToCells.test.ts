import { describe, expect, it } from "vitest";
import { createNode, createProject, type GridNode } from "@ttb/core";
import { produce } from "immer";
import { sideRoot } from "../commands";
import { fromNodeSpace, toNodeSpace } from "../canvas/nodeSpace";
import { cellSnapShift } from "./snapToCells";

describe("snapping to cells", () => {
  it("shifts a box so its centre sits on the cell centre below", () => {
    const project = produce(createProject("Map", "deck"), (d) => {
      const g = createNode({
        type: "grid",
        kind: "square",
        cols: 4,
        rows: 4,
        cell: 10,
        transform: { x: 20, y: 0, rotate: 0, scaleX: 1, scaleY: 1 },
      }) as GridNode;
      sideRoot(d.components[0]!, "face")!.children = [g];
    });
    const root = sideRoot(project.components[0]!, "face")!;
    expect(cellSnapShift(root, { x: 21, y: 12, w: 4, h: 4 }, [])).toEqual({ x: 2, y: 1 });
    expect(cellSnapShift(root, { x: 0, y: 0, w: 4, h: 4 }, [])).toBeUndefined();
  });

  it("finds the same point back through a rotated grid", () => {
    const g = createNode({
      type: "grid",
      kind: "hex",
      cols: 4,
      rows: 4,
      cell: 10,
      transform: { x: 7, y: 3, rotate: 30, scaleX: 1, scaleY: 1 },
    }) as GridNode;
    const root = createNode({ type: "group", children: [g] }) as never;
    const p = { x: 12.5, y: 8.25 };
    const back = fromNodeSpace(root, g, toNodeSpace(root, g, p));
    expect(back.x).toBeCloseTo(p.x);
    expect(back.y).toBeCloseTo(p.y);
  });
});
