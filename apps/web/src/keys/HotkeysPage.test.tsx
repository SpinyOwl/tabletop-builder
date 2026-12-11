import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { useKeymap } from "../keymap/keymapStore";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  useKeymap.getState().replaceAll({});
  localStorage.clear();
});

const press = (init: KeyboardEventInit) => fireEvent.keyDown(window, init);
const row = (name: string) => screen.getByText(name).closest("li")!;

async function openPage() {
  const app = renderApp("/keys");
  await screen.findByRole("heading", { name: "Горячие клавиши" });
  return app;
}

describe("hotkeys page", () => {
  it("lists the actions by scope with their keys", async () => {
    await openPage();
    const everywhere = screen.getByRole("region", { name: "Везде" });
    expect(within(everywhere).getByRole("button", { name: /^Изменить Ctrl\+K/ })).toBeTruthy();
    const editor = screen.getByRole("region", { name: "Редактор" });
    expect(within(editor).getByText("Прямоугольник")).toBeTruthy();
    expect(within(row("Снять выделение")).getByLabelText("Закреплено: навигация")).toBeTruthy();
  });

  it("records a new key, marks the action changed and resets it", async () => {
    await openPage();
    const palette = row("Найти ресурс или команду");
    fireEvent.click(within(palette).getByRole("button", { name: /^Изменить Ctrl\+K/ }));
    expect(within(palette).getByText("Нажмите сочетание…")).toBeTruthy();
    press({ key: "j", code: "KeyJ", ctrlKey: true });
    expect(useKeymap.getState().overrides).toEqual({ "app.palette": ["CmdOrCtrl+J"] });
    expect(within(palette).getByText("изменено")).toBeTruthy();
    fireEvent.click(within(palette).getByRole("button", { name: /^Вернуть клавиши/ }));
    expect(useKeymap.getState().overrides).toEqual({});
  });

  it("cancels recording with Esc", async () => {
    await openPage();
    const palette = row("Найти ресурс или команду");
    fireEvent.click(within(palette).getByRole("button", { name: /^Изменить Ctrl\+K/ }));
    press({ key: "Escape", code: "Escape" });
    expect(within(palette).queryByText("Нажмите сочетание…")).toBeNull();
    expect(useKeymap.getState().overrides).toEqual({});
  });

  it("warns about a taken key and takes it on request", async () => {
    await openPage();
    const exportRow = row("Экспорт");
    fireEvent.click(within(exportRow).getByRole("button", { name: /^Изменить Ctrl\+P/ }));
    press({ key: "k", code: "KeyK", ctrlKey: true });
    const alert = within(exportRow).getByRole("alert");
    expect(alert.textContent).toContain("Ctrl+K уже у: Найти ресурс или команду.");
    expect(useKeymap.getState().overrides).toEqual({});
    fireEvent.click(within(alert).getByRole("button", { name: "Забрать" }));
    expect(useKeymap.getState().overrides).toEqual({
      "app.palette": [],
      "app.export": ["CmdOrCtrl+K"],
    });
  });

  it("adds a second key and removes one", async () => {
    await openPage();
    const rect = row("Прямоугольник");
    fireEvent.click(within(rect).getByRole("button", { name: "Добавить клавишу: Прямоугольник" }));
    press({ key: "f", code: "KeyF" });
    expect(useKeymap.getState().overrides).toEqual({ "editor.tool.rect": ["R", "F"] });
    fireEvent.click(within(rect).getByRole("button", { name: "Убрать R: Прямоугольник" }));
    expect(useKeymap.getState().overrides).toEqual({ "editor.tool.rect": ["F"] });
  });

  it("finds actions by name and by a pressed key", async () => {
    await openPage();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "прям" } });
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Найти по нажатию" }));
    press({ key: "p", code: "KeyP", ctrlKey: true });
    expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("Ctrl+P");
    expect(screen.getAllByRole("listitem").map((li) => li.firstChild!.textContent)).toEqual([
      "Экспорт",
    ]);
  });

  it("opens from anywhere with Ctrl+/ and from the Help menu", async () => {
    const { router } = renderApp("/");
    await screen.findByRole("heading", { name: /Проекты|Projects/ });
    press({ key: "/", code: "Slash", ctrlKey: true });
    expect(router.state.location.pathname).toBe("/keys");
    await router.navigate("/");
    fireEvent.click(screen.getByRole("button", { name: "Меню" }));
    const item = screen.getByRole("menuitem", { name: /Горячие клавиши/ });
    expect(item.textContent).toContain("Ctrl+/");
  });
});
