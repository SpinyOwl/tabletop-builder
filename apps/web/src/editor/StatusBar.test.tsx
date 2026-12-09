import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { I18nProvider } from "../i18n/I18nProvider";
import { useEditor } from "./editorStore";
import { StatusBar } from "./StatusBar";

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

function renderBar() {
  const component = createProject("P", "deck").components[0]!;
  render(
    <I18nProvider>
      <StatusBar component={component} cursor={{ x: 1.25, y: 2 }} />
    </I18nProvider>,
  );
  return component;
}

describe("editor status bar", () => {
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
