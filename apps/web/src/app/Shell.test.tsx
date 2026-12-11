import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("shell", () => {
  it("shows the library page with the settings menus and the build in the footer", async () => {
    renderApp();
    expect(screen.getByRole("heading", { level: 1, name: "Проекты" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Язык интерфейса" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Тема" })).toBeTruthy();
    const footer = await screen.findByRole("contentinfo");
    expect(footer.textContent).toMatch(/Версия 0\.0\.0/);
    expect(within(footer).getByTitle(/· web$/)).toBeTruthy();
  });

  it("shows not found for unknown routes", () => {
    renderApp("/nope");
    expect(screen.getByRole("heading", { name: "Страница не найдена" })).toBeTruthy();
  });

  it("offers to protect local storage from clearing", async () => {
    const platform = createMemoryPlatform();
    platform.storage = {
      estimate: async () => ({ usage: 2048, quota: 1024 * 1024 }),
      persisted: async () => false,
      persist: async () => true,
    };
    renderApp("/", platform);
    expect(await screen.findByText(/Хранится в браузере/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Защитить от очистки" }));
    expect(await screen.findByTitle(/защищены/)).toBeTruthy();
  });
});
