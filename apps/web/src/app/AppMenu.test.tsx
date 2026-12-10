import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function openMenu() {
  fireEvent.click(screen.getByRole("button", { name: "Меню" }));
  return screen.getByRole("menu", { name: "Меню" });
}

describe("app menu", () => {
  it("creates a project from File → New project", async () => {
    const { router } = renderApp("/");
    await screen.findByRole("heading", { name: /Проекты|Projects/ });
    const menu = openMenu();
    expect(within(menu).getByRole("group", { name: "Файл" })).toBeTruthy();
    expect(within(menu).getByRole("group", { name: "Справка" })).toBeTruthy();
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Новый проект…" }));
    expect(await screen.findByRole("dialog")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Отмена" }));
    expect(router.state.location.search).toBe("");
  });

  it("adds the open project's commands and runs them", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells", "deck");
    await platform.projects.save(project);
    renderApp(`/p/${project.id}`, platform);
    await screen.findByRole("complementary", { name: "Проект" });
    const menu = openMenu();
    const undo = within(menu).getByRole("menuitem", { name: /Отменить/ });
    expect((undo as HTMLButtonElement).disabled).toBe(true);
    expect(undo.textContent).toContain("Ctrl+Z");
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Проблемы" }));
    expect(screen.getByRole("region", { name: "Проблемы" })).toBeTruthy();
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
