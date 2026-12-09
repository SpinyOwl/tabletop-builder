import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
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
});
