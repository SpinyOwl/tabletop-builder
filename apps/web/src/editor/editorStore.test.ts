import { afterEach, describe, expect, it } from "vitest";
import { MAX_ZOOM, MIN_ZOOM, useEditor } from "./editorStore";

afterEach(() => useEditor.getState().reset());

describe("editor store", () => {
  it("toggles ids in the selection", () => {
    const { toggle } = useEditor.getState();
    toggle("a");
    toggle("b");
    toggle("a");
    expect(useEditor.getState().selection).toEqual(["b"]);
  });

  it("clears the selection when the side changes", () => {
    useEditor.getState().select(["a"]);
    useEditor.getState().setSide("back");
    expect(useEditor.getState()).toMatchObject({ side: "back", selection: [] });
  });

  it("clamps the zoom", () => {
    useEditor.getState().setView(1000, { x: 1, y: 2 });
    expect(useEditor.getState().zoom).toBe(MAX_ZOOM);
    useEditor.getState().setView(0, { x: 0, y: 0 });
    expect(useEditor.getState().zoom).toBe(MIN_ZOOM);
  });

  it("keeps the brush mode and size until reset", () => {
    useEditor.getState().setBrushMode("fill");
    useEditor.getState().setBrushSize(3);
    expect(useEditor.getState()).toMatchObject({ brushMode: "fill", brushSize: 3 });
    useEditor.getState().reset();
    expect(useEditor.getState()).toMatchObject({ brushMode: "paint", brushSize: 1 });
  });
});
