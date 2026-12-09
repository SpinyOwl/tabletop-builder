import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { createContext } from "@ttb/render-svg";
import { I18nProvider } from "../i18n/I18nProvider";
import { createProjectStore } from "../state/projectStore";
import { ProjectStoreContext } from "../state/context";
import { stubLayoutApis } from "../test/layout";
import { Canvas } from "./Canvas";
import { sideRoot } from "./commands";
import { useEditor } from "./editorStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

function renderCanvas() {
  const project = createProject("Spells", "deck");
  const component = project.components[0]!;
  const store = createProjectStore(createMemoryPlatform());
  store.getState().open(project);
  const onCursor = vi.fn();
  render(
    <I18nProvider>
      <ProjectStoreContext value={store}>
        <Canvas
          componentId={component.id}
          renderCtx={createContext()}
          onPlaceImage={vi.fn()}
          onCursor={onCursor}
        />
      </ProjectStoreContext>
    </I18nProvider>,
  );
  useEditor.getState().setView(4, { x: 0, y: 0 });
  const root = () => sideRoot(store.getState().project!.components[0]!, "face")!;
  return { root, onCursor };
}

describe("canvas", () => {
  it("draws a rectangle with the rect tool and selects it", async () => {
    const { root, onCursor } = renderCanvas();
    const before = root().children.length;
    useEditor.getState().setTool("rect");
    const canvas = await screen.findByTestId("canvas");
    fireEvent.pointerDown(canvas, { clientX: 40, clientY: 40, button: 0 });
    fireEvent.pointerMove(canvas, { clientX: 120, clientY: 100 });
    fireEvent.pointerUp(canvas);
    expect(root().children).toHaveLength(before + 1);
    expect(useEditor.getState().selection).toEqual([root().children.at(-1)!.id]);
    expect(onCursor).toHaveBeenCalled();
  });

  it("clears the selection on a click on empty space", async () => {
    renderCanvas();
    useEditor.getState().select(["missing"]);
    const canvas = await screen.findByTestId("canvas");
    fireEvent.pointerDown(canvas, { clientX: 1000, clientY: 1000, button: 0 });
    fireEvent.pointerUp(canvas);
    expect(useEditor.getState().selection).toEqual([]);
  });
});
