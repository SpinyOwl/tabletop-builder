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

async function structureOf(path: (p: ReturnType<typeof createProject>) => string) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  const app = renderApp(`/p/${project.id}/${path(project)}`, platform);
  const pane = await screen.findByRole("region", { name: "Структура" });
  return { ...app, project, pane };
}

describe("structure of tabs without layers", () => {
  it("lists a table's columns and focuses the picked one's header", async () => {
    const { project, pane } = await structureOf((p) => `t/${p.tables[0]!.id}`);
    const columns = await within(pane).findByRole("tree", { name: "Колонки" });
    const names = project.tables[0]!.columns.map((c) => c.name);
    const items = within(columns).getAllByRole("treeitem");
    expect(items.map((i) => i.querySelector(".layer-name")!.textContent)).toEqual(names);
    fireEvent.click(items[1]!);
    expect(document.activeElement?.closest("th")?.textContent).toContain(names[1]);
  });

  it("lists a deck's cards and selects the picked one", async () => {
    const { project, pane, router } = await structureOf((p) => `d/${p.decks[0]!.id}`);
    const cards = await within(pane).findByRole("tree", { name: "Карты" });
    const [first] = await within(cards).findAllByRole("treeitem");
    fireEvent.keyDown(first!, { key: "Enter" });
    expect(router.state.location.search).toBe("?card=1");
    expect(project.decks[0]).toBeTruthy();
  });
});
