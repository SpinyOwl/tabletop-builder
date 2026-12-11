import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform, type PickedFile } from "@ttb/platform";
import { useKeymap } from "../keymap/keymapStore";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useKeymap.getState().replaceAll({});
});

const question = () => fireEvent.keyDown(window, { key: "?", code: "Slash", shiftKey: true });

describe("cheat sheet", () => {
  it("shows the keys of the open screen and leads to the hotkeys page", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells", "deck");
    await platform.projects.save(project);
    const { router } = renderApp(`/p/${project.id}/c/${project.components[0]!.id}`, platform);
    await screen.findByRole("button", { name: "Отменить" });
    question();
    const sheet = screen.getByRole("dialog", { name: "Клавиши этого экрана" });
    const editor = within(sheet).getByRole("region", { name: "Редактор" });
    expect(within(editor).getByText("Прямоугольник").nextSibling!.textContent).toBe("R");
    expect(within(sheet).getByText("Найти ресурс или команду")).toBeTruthy();
    fireEvent.click(within(sheet).getByRole("button", { name: "Все клавиши и настройка" }));
    expect(router.state.location.pathname).toBe("/keys");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("leaves out the editor's keys outside the editor", async () => {
    renderApp("/");
    await screen.findByRole("heading", { name: /Проекты|Projects/ });
    question();
    const sheet = screen.getByRole("dialog");
    expect(within(sheet).queryByText("Прямоугольник")).toBeNull();
    expect(within(sheet).getByText("Горячие клавиши")).toBeTruthy();
  });
});

describe("hotkeys page tools", () => {
  it("applies a preset and tells a custom set", async () => {
    renderApp("/keys");
    await screen.findByRole("heading", { name: "Горячие клавиши" });
    const preset = screen.getByRole("combobox", { name: "Раскладка" }) as HTMLSelectElement;
    expect(preset.value).toBe("default");
    fireEvent.change(preset, { target: { value: "figma" } });
    expect(useKeymap.getState().overrides["editor.tool.ellipse"]).toEqual(["O"]);
    fireEvent.change(preset, { target: { value: "photoshop" } });
    expect(useKeymap.getState().overrides["editor.tool.ellipse"]).toEqual(["Shift+U"]);
    expect(useKeymap.getState().overrides["editor.fit"]).toBeUndefined();
    useKeymap.getState().setKeys("app.palette", ["F1"]);
    expect(await screen.findByRole("option", { name: "Своя" })).toBeTruthy();
  });

  it("loads keys from a file", async () => {
    const platform = createMemoryPlatform();
    const file: PickedFile = {
      name: "keys.json",
      type: "application/json",
      data: new TextEncoder().encode(
        '{"format":"ttb-keymap","version":1,"keys":{"app.export":["F2"]}}',
      ),
    };
    platform.files.pick = () => Promise.resolve([file]);
    renderApp("/keys", platform);
    await screen.findByRole("heading", { name: "Горячие клавиши" });
    fireEvent.click(screen.getByRole("button", { name: "Загрузить из файла" }));
    expect(await screen.findByText("Клавиши загружены из «keys.json».")).toBeTruthy();
    expect(useKeymap.getState().overrides).toEqual({ "app.export": ["F2"] });
  });
});
