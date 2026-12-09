import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";
import { AUTOSAVE_DELAY_MS } from "../state/projectStore";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

describe("shell", () => {
  it("renders in Russian by default and switches language", async () => {
    renderApp();
    expect(await screen.findByRole("heading", { level: 1, name: "Проекты" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Projects");
    expect(localStorage.getItem("ttb:locale")).toBe("en");
  });

  it("applies the chosen theme to the root element", () => {
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Тёмная" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("shows not found for unknown routes", () => {
    renderApp("/nope");
    expect(screen.getByRole("heading", { name: "Страница не найдена" })).toBeTruthy();
  });
});

describe("library", () => {
  it("offers presets when empty and creates a deck project", async () => {
    const { router, platform } = renderApp();
    fireEvent.click(await screen.findByRole("button", { name: /Колода/ }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(screen.getByLabelText("Название"), { target: { value: "Spells" } });
    fireEvent.click(screen.getByRole("button", { name: "Создать" }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/p\/p_/));
    expect(dialog.isConnected).toBe(false);
    const [summary] = await platform.projects.list();
    expect(summary).toMatchObject({ name: "Spells", decks: 1 });
  });

  it("lists saved projects and deletes one", async () => {
    const platform = createMemoryPlatform();
    await platform.projects.save(createProject("Alpha"));
    renderApp("/", platform);
    expect(await screen.findByText("Alpha")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Удалить" }));
    await waitFor(() => expect(screen.queryByText("Alpha")).toBeNull());
    expect(await platform.projects.list()).toEqual([]);
  });
});

describe("project overview", () => {
  it("renames with autosave and adds components", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells", "deck");
    await platform.projects.save(project);
    renderApp(`/p/${project.id}`, platform);

    const title = await screen.findByLabelText("Название");
    vi.useFakeTimers();
    fireEvent.change(title, { target: { value: "Spells 2" } });
    fireEvent.click(screen.getByRole("button", { name: "+ Жетон" }));
    expect(screen.getByText("Изменения…")).toBeTruthy();
    await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY_MS + 10);
    vi.useRealTimers();

    const saved = await platform.projects.load(project.id);
    expect(saved?.name).toBe("Spells 2");
    expect(saved?.components.map((c) => c.kind)).toEqual(["card", "token"]);
    expect(screen.getByText("Сохранено")).toBeTruthy();
  });

  it("reports a missing project", async () => {
    renderApp("/p/unknown");
    expect(await screen.findByText("Проект не найден.")).toBeTruthy();
  });
});
