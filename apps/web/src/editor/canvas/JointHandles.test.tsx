import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { useEditor } from "../editorStore";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useEditor.getState().reset();
});

async function openPart() {
  const platform = createMemoryPlatform();
  const project = createProject("Heroes", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
  const tree = await screen.findByRole("tree", { name: "Элементы" });
  fireEvent.click(within(tree).getAllByRole("treeitem")[0]!);
  fireEvent.click(screen.getByRole("button", { name: "Добавить взаимодействие" }));
  act(() => useEditor.getState().setView(4, { x: 0, y: 0 }));
}

const handles = () =>
  [...screen.getByTestId("canvas").querySelectorAll("[data-joint-handle]")].map((h) =>
    h.getAttribute("data-joint-handle"),
  );

describe("joint handles on the canvas", () => {
  it("shows the pivot of a selected dial and both ends of a slide", async () => {
    await openPart();
    expect(handles()).toEqual(["pivot"]);
    fireEvent.change(screen.getByLabelText("Тип"), { target: { value: "slide" } });
    expect(handles()).toEqual(["from", "to"]);
    act(() => useEditor.getState().select([]));
    expect(handles()).toEqual([]);
  });
});

const tags = () =>
  [...screen.getByTestId("canvas").querySelectorAll(".joint-tag")].map((t) => t.textContent);

describe("joint handle tags", () => {
  it("names the pivot and the slide ends", async () => {
    await openPart();
    expect(tags()).toEqual(["ось"]);
    fireEvent.change(screen.getByLabelText("Тип"), { target: { value: "slide" } });
    expect(tags()).toEqual(["начало", "конец"]);
    expect(screen.getByRole("group", { name: "Конец" })).toBeTruthy();
  });
});

describe("motion badge", () => {
  it("shows the selected part's test value while the canvas test is on", async () => {
    await openPart();
    const badge = () => screen.getByTestId("canvas").querySelector(".motion-badge");
    expect(badge()).toBeNull();
    act(() => useEditor.getState().setMotionTest(true));
    expect(badge()?.textContent).toBe("= 0");
    const slider = screen.getByRole("slider", { name: "Проверить движение" });
    fireEvent.change(slider, { target: { value: "4" } });
    expect(badge()?.textContent).toBe("= 4");
  });
});
