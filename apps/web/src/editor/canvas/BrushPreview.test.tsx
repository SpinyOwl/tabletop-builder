import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { createNode, type GroupNode } from "@ttb/core";
import { useEditor } from "../editorStore";
import { BrushPreview } from "./BrushPreview";

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

const terrains = [{ id: "forest", name: "Forest", fill: "#86b06f" }];

function renderPreview(at: { x: number; y: number }) {
  const root = createNode({ type: "group" }) as GroupNode;
  root.children = [createNode({ type: "grid", kind: "square", cols: 5, rows: 5, cell: 10 })];
  const { container } = render(
    <svg>
      <BrushPreview root={root} at={at} terrains={terrains} px={1} />
    </svg>,
  );
  return () => container.querySelector("path.brush-preview");
}

const cellCount = (d: string | null) => d?.match(/M/g)?.length ?? 0;

describe("brush preview", () => {
  it("ghosts the footprint in the brush colour while the brush is active", () => {
    const preview = renderPreview({ x: 25, y: 25 });
    expect(preview()).toBeNull();
    act(() => useEditor.getState().setTool("brush"));
    expect(preview()!.getAttribute("fill")).toBe("#86b06f");
    expect(cellCount(preview()!.getAttribute("d"))).toBe(1);
    act(() => useEditor.getState().setBrushSize(3));
    expect(cellCount(preview()!.getAttribute("d"))).toBe(25);
  });

  it("shows the eraser's cells unfilled and nothing for the pipette", () => {
    const preview = renderPreview({ x: 25, y: 25 });
    act(() => useEditor.getState().setTool("cellEraser"));
    expect(preview()!.getAttribute("fill")).toBe("none");
    act(() => useEditor.getState().setBrushMode("pick"));
    expect(preview()).toBeNull();
  });
});
