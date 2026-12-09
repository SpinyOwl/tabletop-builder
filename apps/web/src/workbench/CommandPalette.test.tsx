import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function openPalette() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  const app = renderApp(`/p/${project.id}`, platform);
  await screen.findByRole("complementary", { name: "Проект" });
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  const input = screen.getByRole("combobox", { name: "Найти ресурс или команду" });
  return { ...app, project, input };
}

describe("command palette", () => {
  it("opens a resource found by name with Enter", async () => {
    const { input, router, project } = await openPalette();
    fireEvent.change(input, { target: { value: "templ" } });
    expect(screen.getByRole("option", { selected: true }).textContent).toContain("Deck template");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(router.state.location.pathname).toBe(`/p/${project.id}/c/${project.components[0]!.id}`);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("moves through results with the arrows and runs commands", async () => {
    const { input } = await openPalette();
    fireEvent.change(input, { target: { value: "проблемы" } });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByRole("region", { name: "Проблемы" })).toBeTruthy();
  });

  it("says when nothing matches and closes with Escape", async () => {
    const { input } = await openPalette();
    fireEvent.change(input, { target: { value: "zzz" } });
    expect(screen.getByText("Ничего не найдено.")).toBeTruthy();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
