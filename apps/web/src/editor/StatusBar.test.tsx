import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createNode, createPrintProfile, createProject, type Component } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { I18nProvider } from "../i18n/I18nProvider";
import { ProjectStoreContext } from "../state/context";
import { createProjectStore } from "../state/projectStore";
import { useEditor } from "./editorStore";
import { StatusBar } from "./StatusBar";

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

function renderBar(prepare?: (c: Component) => void) {
  const project = createProject("P", "deck");
  project.printProfiles = [createPrintProfile({ name: "A4" })];
  const component = project.components[0]!;
  prepare?.(component);
  const store = createProjectStore(createMemoryPlatform());
  store.getState().open(project);
  render(
    <I18nProvider>
      <ProjectStoreContext value={store}>
        <StatusBar
          component={component}
          cursor={{ x: 1.25, y: 2 }}
          maps={{ terrains: TERRAINS, tables: [] }}
        />
      </ProjectStoreContext>
    </I18nProvider>,
  );
  return component;
}

const TERRAINS = [{ id: "forest", name: "Лес", fill: "#86b06f" }];

describe("editor status bar", () => {
  it("names the map cell under the cursor and toggles snapping to cells", () => {
    renderBar((c) => {
      const cells = { "0,0": { terrain: "forest" } };
      c.face.children.push(
        createNode({ type: "grid", kind: "square", cols: 2, rows: 2, cell: 10, cells }),
      );
    });
    expect(screen.getByText("0101 · Лес")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "К клеткам" }));
    expect(useEditor.getState().snapToCells).toBe(true);
  });

  it("says how a board larger than the paper prints", () => {
    renderBar((c) => Object.assign(c, { width: 500, height: 500 }));
    expect(screen.getByText("Печать «A4»: на 6 листах")).toBeTruthy();
  });

  it("gives no print hint for a card", () => {
    renderBar();
    expect(screen.queryByText(/Печать «A4»/)).toBeNull();
  });

  it("names the component with its size and the cursor in mm", () => {
    const c = renderBar();
    expect(screen.getByText(`${c.name} · ${c.width} × ${c.height} мм`)).toBeTruthy();
    expect(screen.getByText("1.3, 2.0 мм")).toBeTruthy();
  });

  it("picks the snap step from a menu", () => {
    renderBar();
    fireEvent.click(screen.getByRole("button", { name: "Шаг" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "2 мм" }));
    expect(useEditor.getState().snap).toBe(2);
  });

  it("toggles guides with a pressed button", () => {
    renderBar();
    const guides = screen.getByRole("button", { name: "Направляющие" });
    const before = useEditor.getState().showGuides;
    expect(guides.getAttribute("aria-pressed")).toBe(String(before));
    fireEvent.click(guides);
    expect(useEditor.getState().showGuides).toBe(!before);
  });
});
