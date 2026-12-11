import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(cleanup);

const HEADINGS = { variables: "Переменные", icons: "Иконки", keywords: "Ключевые слова" };

async function openResources(
  tab: keyof typeof HEADINGS,
  prepare?: (project: Project) => void,
  platform = createMemoryPlatform(),
) {
  const project = createProject("Ashes");
  prepare?.(project);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/resources/${tab}`, platform);
  await screen.findByRole("heading", { name: HEADINGS[tab] });
  const saved = async () => (await platform.projects.load(project.id)) as Project;
  return { saved };
}

describe("resources page", () => {
  it("puts how to add an entry in the tab's tool bar", async () => {
    await openResources("variables");
    const bar = screen.getByRole("toolbar", { name: "Переменные" });
    expect(within(bar).getByRole("button", { name: /Переменная/ })).toBeTruthy();
    cleanup();
    await openResources("icons");
    const icons = screen.getByRole("toolbar", { name: "Иконки" });
    expect(within(icons).getByRole("button", { name: "Загрузить SVG/PNG" })).toBeTruthy();
    expect(screen.getByText(/Своих значков пока нет/)).toBeTruthy();
  });

  it("uploads icons with codes from file names, renames and deletes them", async () => {
    const platform = createMemoryPlatform();
    const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>");
    platform.files.pick = async () => [{ name: "Fire Bolt.svg", type: "image/svg+xml", data: svg }];
    const { saved } = await openResources("icons", undefined, platform);
    expect(screen.getByText(":fire:")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Загрузить SVG/PNG" }));
    const code = await screen.findByLabelText("Код");
    expect(code).toHaveProperty("value", "fire_bolt");
    fireEvent.change(code, { target: { value: "bolt!" } });
    await waitFor(async () => expect((await saved()).icons[0]?.code).toBe("bolt"));
    expect((await saved()).assets).toHaveLength(1);
    fireEvent.click(screen.getByTitle("Удалить"));
    await waitFor(async () => expect((await saved()).icons).toEqual([]));
  });

  it("adds, styles, explains and deletes a keyword", async () => {
    const { saved } = await openResources("keywords", (p) => {
      p.locales = ["ru", "en"];
      p.defaultLocale = "ru";
    });
    fireEvent.change(screen.getByLabelText("Новое ключевое слово"), {
      target: { value: " Haste " },
    });
    fireEvent.click(screen.getByRole("button", { name: "+ Слово" }));
    expect(await screen.findByText("{{keyword:Haste}}")).toBeTruthy();
    fireEvent.click(screen.getByTitle("Курсив").querySelector("input")!);
    fireEvent.change(screen.getByLabelText("Цвет Haste"), { target: { value: "#aa0000" } });
    fireEvent.change(screen.getByLabelText("Подсказка Haste en"), {
      target: { value: "Acts first" },
    });
    fireEvent.change(screen.getByLabelText(/^Имя на .*: Haste$/), { target: { value: " Rush " } });
    await waitFor(async () =>
      expect((await saved()).keywords).toEqual([
        {
          name: "Haste",
          names: { en: "Rush" },
          style: { bold: true, italic: true, color: "#aa0000" },
          reminder: { en: "Acts first" },
        },
      ]),
    );
    fireEvent.click(screen.getByRole("button", { name: "Удалить" }));
    await waitFor(async () => expect((await saved()).keywords).toEqual([]));
    expect(screen.getByText(/Ключевых слов пока нет/)).toBeTruthy();
  });

  it("sends the old resources link to the variables tab", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Ashes");
    await platform.projects.save(project);
    const { router } = renderApp(`/p/${project.id}/resources`, platform);
    expect(await screen.findByRole("heading", { name: "Переменные" })).toBeTruthy();
    expect(router.state.location.pathname).toBe(`/p/${project.id}/resources/variables`);
  });

  it("reports an unknown project", async () => {
    renderApp("/p/p_missing/resources/icons");
    expect(await screen.findByText("Проект не найден.")).toBeTruthy();
  });

  it("adds, edits, retypes and deletes a variable", async () => {
    const { saved } = await openResources("variables");
    const add = screen.getByRole("button", { name: "+ Переменная" });
    fireEvent.change(screen.getByLabelText("Имя новой переменной"), { target: { value: "2x" } });
    expect(add).toHaveProperty("disabled", true);
    fireEvent.change(screen.getByLabelText("Имя новой переменной"), { target: { value: "year" } });
    fireEvent.click(add);
    fireEvent.change(await screen.findByLabelText("year"), { target: { value: "2026" } });
    fireEvent.change(screen.getByLabelText("Тип year"), { target: { value: "number" } });
    await waitFor(async () =>
      expect((await saved()).variables.year).toEqual({ type: "number", value: 2026 }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Удалить" }));
    await waitFor(async () => expect((await saved()).variables.year).toBeUndefined());
  });

  it("keeps text per language in multi-language projects", async () => {
    const { saved } = await openResources("variables", (p) => {
      p.locales = ["ru", "en"];
      p.defaultLocale = "ru";
      p.variables.game = { type: "text", value: "Пепел" };
    });
    fireEvent.change(screen.getByLabelText("game en"), { target: { value: "Ashes" } });
    await waitFor(async () =>
      expect((await saved()).variables.game?.value).toEqual({ ru: "Пепел", en: "Ashes" }),
    );
  });
});
