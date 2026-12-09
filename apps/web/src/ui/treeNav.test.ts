import { describe, expect, it } from "vitest";
import { treeKeyMove, visibleRows } from "./treeNav";

interface N {
  key: string;
  children: N[];
}
const n = (key: string, ...children: N[]): N => ({ key, children });
const tree = [n("a", n("a1"), n("a2")), n("b", n("b1"))];

describe("tree navigation", () => {
  it("shows children of expanded nodes only", () => {
    const rows = visibleRows(tree, new Set(["a"]));
    expect(rows.map((r) => `${r.node.key}@${r.level}`)).toEqual(["a@1", "a1@2", "a2@2", "b@1"]);
    expect(rows[1]!.parent).toBe("a");
  });

  it("moves up, down, home and end", () => {
    const open = new Set(["a"]);
    const rows = visibleRows(tree, open);
    expect(treeKeyMove(rows, "a", "ArrowDown", open)).toEqual({ kind: "focus", key: "a1" });
    expect(treeKeyMove(rows, "a1", "ArrowUp", open)).toEqual({ kind: "focus", key: "a" });
    expect(treeKeyMove(rows, "a", "ArrowUp", open)).toBeUndefined();
    expect(treeKeyMove(rows, "a2", "End", open)).toEqual({ kind: "focus", key: "b" });
    expect(treeKeyMove(rows, "b", "Home", open)).toEqual({ kind: "focus", key: "a" });
  });

  it("expands, enters, collapses and goes to the parent", () => {
    const closed = new Set<string>();
    const open = new Set(["a"]);
    const rows = visibleRows(tree, open);
    expect(treeKeyMove(visibleRows(tree, closed), "a", "ArrowRight", closed)).toEqual({
      kind: "expand",
      key: "a",
    });
    expect(treeKeyMove(rows, "a", "ArrowRight", open)).toEqual({ kind: "focus", key: "a1" });
    expect(treeKeyMove(rows, "a1", "ArrowRight", open)).toBeUndefined();
    expect(treeKeyMove(rows, "a1", "ArrowLeft", open)).toEqual({ kind: "focus", key: "a" });
    expect(treeKeyMove(rows, "a", "ArrowLeft", open)).toEqual({ kind: "collapse", key: "a" });
    expect(treeKeyMove(rows, "b", "ArrowLeft", open)).toBeUndefined();
    expect(treeKeyMove(rows, "missing", "ArrowDown", open)).toBeUndefined();
    expect(treeKeyMove(rows, "a", "x", open)).toBeUndefined();
  });
});
