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

async function openViewBar() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}`, platform);
  await screen.findByRole("complementary", { name: "Проект" });
  const bar = screen.getByRole("navigation", { name: "Виды" });
  const button = (name: string) => within(bar).getByRole("button", { name });
  return { button, platform, project };
}

describe("view bar", () => {
  it("hides and shows the project tree, remembering the choice", async () => {
    const { button, platform, project } = await openViewBar();
    expect(button("Проект").getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(button("Проект"));
    expect(screen.queryByRole("complementary", { name: "Проект" })).toBeNull();
    cleanup();
    renderApp(`/p/${project.id}`, platform);
    const bar = await screen.findByRole("navigation", { name: "Виды" });
    expect(within(bar).getByRole("button", { name: "Проект" }).getAttribute("aria-pressed")).toBe(
      "false",
    );
  });

  it("opens the palette and the problems panel", async () => {
    const { button } = await openViewBar();
    fireEvent.click(button("Найти ресурс или команду"));
    expect(screen.getByRole("combobox", { name: "Найти ресурс или команду" })).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
    fireEvent.click(button("Проблемы"));
    expect(screen.getByRole("region", { name: "Проблемы" })).toBeTruthy();
    expect(button("Проблемы").getAttribute("aria-pressed")).toBe("true");
  });
});
