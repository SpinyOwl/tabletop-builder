import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "./App";
import { I18nProvider } from "../i18n/I18nProvider";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function renderApp() {
  return render(
    <I18nProvider>
      <App />
    </I18nProvider>,
  );
}

describe("App", () => {
  it("renders in Russian by default", () => {
    renderApp();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Проекты");
  });

  it("switches language and remembers it", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Projects");
    expect(localStorage.getItem("ttb:locale")).toBe("en");
  });

  it("applies the chosen theme to the root element", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Тёмная" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});
