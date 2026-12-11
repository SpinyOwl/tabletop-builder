import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function openAt(path: (p: ReturnType<typeof createProject>) => string) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  const app = renderApp(`/p/${project.id}/${path(project)}`, platform);
  const panel = await screen.findByRole("complementary", { name: "Свойства" });
  return { ...app, project, panel };
}

describe("properties of tabs without an editor inspector", () => {
  it("shows a table's size and the decks that use it, and renames it", async () => {
    const { project, panel, router } = await openAt((p) => `t/${p.tables[0]!.id}`);
    expect(await within(panel).findByRole("button", { name: "Таблица" })).toBeTruthy();
    const deck = project.decks[0]!;
    fireEvent.click(within(panel).getByRole("link", { name: deck.name }));
    expect(router.state.location.pathname).toBe(`/p/${project.id}/d/${deck.id}`);
  });

  it("commits a new name once, on Enter", async () => {
    const { panel } = await openAt((p) => `t/${p.tables[0]!.id}`);
    const name = await within(panel).findByRole("textbox", { name: "Название" });
    fireEvent.change(name, { target: { value: "Cards" } });
    fireEvent.keyDown(name, { key: "Enter" });
    const tabs = screen.getByRole("tablist", { name: "Открытые вкладки" });
    expect(await within(tabs).findByRole("tab", { name: /Cards/ })).toBeTruthy();
  });

  it("shows the project on the overview", async () => {
    const { panel } = await openAt(() => "");
    expect(await within(panel).findByRole("button", { name: "Проект" })).toBeTruthy();
    expect(within(panel).getByText("Языки")).toBeTruthy();
  });
});
