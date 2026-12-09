import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("shell", () => {
  it("shows the start page with the settings menus and the build in the footer", () => {
    renderApp();
    expect(screen.getByRole("heading", { level: 1, name: "Tabletop Builder" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Язык" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Тема" })).toBeTruthy();
    expect(screen.getByRole("contentinfo").textContent).toMatch(/0\.0\.0 · local · web/);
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
    expect(await screen.findByText(/Занято/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Защитить от очистки" }));
    expect(await screen.findByTitle(/защищены/)).toBeTruthy();
  });
});
