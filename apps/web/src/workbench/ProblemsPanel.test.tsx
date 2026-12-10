import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createComponent, createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function openWith(prepare: (project: Project) => void) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  prepare(project);
  await platform.projects.save(project);
  const app = renderApp(`/p/${project.id}`, platform);
  await screen.findByRole("complementary", { name: "Проект" });
  return { ...app, project };
}

describe("problems panel", () => {
  it("counts no problems in a fresh project", async () => {
    await openWith(() => undefined);
    fireEvent.click(screen.getByRole("button", { name: "Проблемы: 0" }));
    expect(screen.getByText("Проблем не найдено.")).toBeTruthy();
  });

  it("lists broken references and opens the resource that fixes one", async () => {
    let variantId = "";
    const { router, project } = await openWith((p) => {
      const variant = createComponent("card", { name: "Rare", extends: "c_gone" });
      variantId = variant.id;
      p.components.push(variant);
      p.tables = [];
    });
    fireEvent.click(screen.getByRole("button", { name: "Проблемы: 2" }));
    const panel = screen.getByRole("region", { name: "Проблемы" });
    expect(within(panel).getByText("«Deck»: таблица удалена")).toBeTruthy();
    fireEvent.click(within(panel).getByRole("button", { name: "«Rare»: компонент удалён" }));
    expect(router.state.location.pathname).toBe(`/p/${project.id}/c/${variantId}`);
  });

  it("finds a card whose text does not fit and shows it in the deck", async () => {
    const { router, project } = await openWith((p) => {
      const table = p.tables[0]!;
      const text = table.columns.find((c) => c.name === "Text")!;
      table.rows[1]!.cells[text.id] = "Many words that never end. ".repeat(200);
    });
    const button = await screen.findByRole("button", { name: /^Проблемы: [1-9]/ });
    fireEvent.click(button);
    const panel = screen.getByRole("region", { name: "Проблемы" });
    fireEvent.click(
      within(panel).getByRole("button", { name: /«Deck», карта 3: текст не помещается/ }),
    );
    const deck = project.decks[0]!;
    expect(router.state.location.pathname).toBe(`/p/${project.id}/d/${deck.id}`);
    expect(router.state.location.search).toBe("?card=3");
    const card = await screen.findByRole("listitem", { name: "Heal (1)" });
    expect(card.getAttribute("aria-current")).toBe("true");
  });

  it("names deck rows with a bad copy count", async () => {
    await openWith((p) => {
      const deck = p.decks[0]!;
      p.tables[0]!.rows[0]!.cells[deck.countColumn!] = "many";
    });
    fireEvent.click(await screen.findByRole("button", { name: /^Проблемы: [1-9]/ }));
    const panel = screen.getByRole("region", { name: "Проблемы" });
    expect(within(panel).getByText("«Deck», строка 1: число копий — не целое число")).toBeTruthy();
  });

  it("remembers whether the panel is open", async () => {
    await openWith(() => undefined);
    fireEvent.click(screen.getByRole("button", { name: "Проблемы: 0" }));
    cleanup();
    await openWith(() => undefined);
    expect(screen.getByRole("region", { name: "Проблемы" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Скрыть" }));
    expect(screen.queryByRole("region", { name: "Проблемы" })).toBeNull();
  });
});
