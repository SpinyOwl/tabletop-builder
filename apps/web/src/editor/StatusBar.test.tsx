import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createNode, createProject, type Component } from "@ttb/core";
import { I18nProvider } from "../i18n/I18nProvider";
import { useEditor } from "./editorStore";
import { StatusBar } from "./StatusBar";

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

function renderBar(prepare?: (c: Component) => void) {
  const component = createProject("P", "deck").components[0]!;
  prepare?.(component);
  render(
    <I18nProvider>
      <StatusBar component={component} cursor={{ x: 1.25, y: 2 }} terrains={TERRAINS} />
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
