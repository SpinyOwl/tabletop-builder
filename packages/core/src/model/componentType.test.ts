import { describe, expect, it } from "vitest";
import { componentType } from "./componentType";
import { createComponent, createGroup, createNode } from "./factory";
import type { ComponentKind } from "./component";
import type { Node } from "./node";

const withFace = (kind: ComponentKind, ...nodes: Node[]) =>
  createComponent(kind, { face: createGroup([createGroup(nodes)]) });

const fold = () => createNode({ type: "dieline", d: "M0 0H10", kind: "fold" });
const cut = () => createNode({ type: "dieline", d: "M0 0H10", kind: "cut" });
const html = () => createNode({ type: "html", w: 10, h: 10 });
const track = () => createNode({ type: "track", w: 100, h: 100 });
const grid = () => createNode({ type: "grid", kind: "square", cols: 2, rows: 2, cell: 10 });

describe("componentType", () => {
  it("is the kind when the content says nothing narrower", () => {
    for (const kind of ["card", "character", "board", "token", "sheet", "box"] as const)
      expect(componentType(createComponent(kind))).toBe(kind);
  });

  it("calls a folded token a standee, but not a cut one", () => {
    expect(componentType(withFace("token", fold()))).toBe("standee");
    expect(componentType(withFace("token", cut()))).toBe("token");
  });

  it("finds a fold on the back too", () => {
    const token = createComponent("token", { back: createGroup([fold()]) });
    expect(componentType(token)).toBe("standee");
  });

  it("calls a board with a track and no grid a track", () => {
    expect(componentType(withFace("board", track()))).toBe("track");
    expect(componentType(withFace("board", track(), grid()))).toBe("board");
  });

  it("calls a card with HTML an HTML card", () => {
    expect(componentType(withFace("card", html()))).toBe("htmlCard");
    expect(componentType(withFace("character", html()))).toBe("character");
  });
});
