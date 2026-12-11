import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "../i18n/I18nProvider";
import { LanguageMenu, ThemeMenu } from "./SettingsMenus";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function renderMenus() {
  render(
    <I18nProvider>
      <LanguageMenu />
      <ThemeMenu />
    </I18nProvider>,
  );
}

describe("settings menus", () => {
  it("switches language from the pop-up", () => {
    renderMenus();
    fireEvent.click(screen.getByRole("button", { name: "Язык интерфейса" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "English" }));
    expect(screen.getByRole("button", { name: "Interface language" })).toBeTruthy();
    expect(screen.queryByRole("menu")).toBeNull();
    expect(localStorage.getItem("ttb:locale")).toBe("en");
  });

  it("applies the chosen theme", () => {
    renderMenus();
    const button = screen.getByRole("button", { name: "Тема" });
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("menuitemradio", { name: "Авто" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Тёмная" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("closes on Escape or an outside click and moves focus with arrows", () => {
    renderMenus();
    fireEvent.click(screen.getByRole("button", { name: "Тема" }));
    const menu = screen.getByRole("menu");
    expect(document.activeElement?.textContent).toBe("Авто");
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement?.textContent).toBe("Светлая");
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(document.activeElement?.textContent).toBe("Тёмная");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Язык интерфейса" }));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
