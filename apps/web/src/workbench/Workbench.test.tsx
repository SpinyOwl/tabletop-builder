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

async function openWorkbench() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  const app = renderApp(`/p/${project.id}`, platform);
  const sidebar = await screen.findByRole("complementary", { name: "Проект" });
  return { ...app, project, sidebar };
}

describe("workbench", () => {
  it("frames the project with a path, a sidebar and a status bar", async () => {
    const { sidebar } = await openWorkbench();
    const path = screen.getByRole("navigation", { name: "Путь" });
    expect(within(path).getByRole("link", { name: "Проекты" })).toHaveProperty("pathname", "/");
    expect(within(path).getByText("Spells")).toBeTruthy();
    expect(within(sidebar).getByRole("link", { name: "Обзор" }).className).toContain("active");
  });

  it("opens project views from the sidebar", async () => {
    const { sidebar, router } = await openWorkbench();
    fireEvent.click(within(sidebar).getByRole("link", { name: "Ресурсы" }));
    expect(router.state.location.pathname).toMatch(/\/resources$/);
    fireEvent.click(within(sidebar).getByRole("link", { name: "Deck template" }));
    expect(router.state.location.pathname).toMatch(/\/c\/c_/);
    expect(await screen.findByRole("button", { name: "Отменить" })).toBeTruthy();
  });

  it("reports an unknown project", async () => {
    renderApp("/p/p_missing");
    expect(await screen.findByText("Проект не найден.")).toBeTruthy();
  });
});
