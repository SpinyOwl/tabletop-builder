import { describe, expect, it } from "vitest";
import { gridSize } from "../grid/geometry";
import type { GridNode, TrackNode } from "../model/node";
import { trackSpaces } from "../track/spaces";
import { buildBoard, sheetsToPrint } from "./boards";

const build = (kind: Parameters<typeof buildBoard>[0]["kind"], width = 457, height = 457) =>
  buildBoard({ kind, name: "Board", width, height });

describe("board presets", () => {
  it("fits a centred hex map inside the margins", () => {
    const board = build("hexMap");
    expect(board).toMatchObject({ kind: "board", width: 457, height: 457 });
    const grid = board.face.children[1] as GridNode;
    const size = gridSize(grid);
    expect(grid).toMatchObject({ kind: "hex", cell: 25, cols: 16, labels: "colrow" });
    expect(size.w).toBeLessThanOrEqual(457 - 30);
    expect(grid.transform.x).toBeCloseTo((457 - size.w) / 2);
  });

  it("puts sixty score spaces around a square board", () => {
    const track = build("scoreTrack").face.children[1] as TrackNode;
    expect(trackSpaces(track)).toHaveLength(60);
  });

  it("makes a blank board with only its paper", () => {
    expect(build("blank", 297, 420).face.children).toHaveLength(1);
    expect((build("squareMap", 297, 420).face.children[1] as GridNode).cols).toBe(10);
  });

  it("counts the A4 sheets a board prints on", () => {
    expect(sheetsToPrint(150, 200)).toBe(1);
    expect(sheetsToPrint(297, 420)).toBe(4);
    expect(sheetsToPrint(457, 457)).toBe(6);
  });
});
