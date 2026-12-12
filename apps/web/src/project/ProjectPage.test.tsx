import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";

beforeAll(stubLayoutApis);

const view = () => within(screen.getByRole("region", { name: "Рабочая область" }));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function openSaved(name = "Alpha") {
  const platform = createMemoryPlatform();
  const project = createProject(name);
  await platform.projects.save(project);
  const app = renderApp(`/p/${project.id}`, platform);
  await screen.findByDisplayValue(name);
  return { ...app, project };
}

describe("project page", () => {
  it("shows decks and templates as previews without a back link", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells", "deck");
    await platform.projects.save(project);
    const { container } = renderApp(`/p/${project.id}`, platform);
    await screen.findByDisplayValue("Spells");
    expect(view().queryByRole("link", { name: /К проектам/ })).toBeNull();
    expect(view().getByRole("region", { name: "Сборка" })).toBeTruthy();
    await waitFor(() =>
      expect(container.querySelectorAll(".ov-thumb svg:not(.lucide)")).toHaveLength(2),
    );
  });

  it("splits the overview into the tree's four sections", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells", "deck");
    await platform.projects.save(project);
    renderApp(`/p/${project.id}`, platform);
    await screen.findByDisplayValue("Spells");
    const titles = view()
      .getAllByRole("region")
      .map((r) => r.getAttribute("aria-label"));
    expect(titles).toEqual(["Шаблоны", "Данные", "Сборка", "Печать"]);
    const data = view().getByRole("region", { name: "Данные" });
    expect(within(data).getByRole("link").textContent).toMatch(/строк: \d+ · колонок: \d+/);
    const print = view().getByRole("region", { name: "Печать" });
    expect(within(print).getByRole("link").textContent).toContain("A4 · книжная");
  });

  it("shows a not-found message for an unknown project", async () => {
    renderApp("/p/p_missing");
    expect(await screen.findByText("Проект не найден.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "К проектам" })).toBeTruthy();
  });

  it("renames the project and saves it", async () => {
    const { platform, project } = await openSaved();
    fireEvent.change(screen.getByLabelText("Название"), { target: { value: "Beta" } });
    await waitFor(async () =>
      expect((await platform.projects.load(project.id))?.name).toBe("Beta"),
    );
  });

  it("adds a deck with its template and table and opens it", async () => {
    const { router } = await openSaved();
    expect(screen.getByText("Колод нет.")).toBeTruthy();
    fireEvent.click(view().getByRole("button", { name: "Колода" }));
    const dialog = screen.getByRole("dialog", { name: "Новая колода" });
    expect(within(dialog).getByLabelText<HTMLInputElement>("Название").value).toBe("Колода 1");
    fireEvent.click(within(dialog).getByRole("button", { name: "Создать" }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/\/d\/d_/));
  });

  it("adds a blank hex token and deletes it", async () => {
    const { router, project, platform } = await openSaved();
    fireEvent.click(view().getByRole("button", { name: "Шаблон" }));
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "+ Жетон · гекс, острый верх",
      }),
    );
    await waitFor(async () => {
      const saved = (await platform.projects.load(project.id)) as Project;
      expect(saved.templates.at(-1)?.shape).toEqual({ kind: "hex", orientation: "pointy" });
    });
    await waitFor(() => expect(router.state.location.pathname).toMatch(/\/c\/c_/));
    void router.navigate(`/p/${project.id}`);
    expect(await view().findByRole("link", { name: /^Жетон/ })).toBeTruthy();
    fireEvent.click(view().getByRole("button", { name: "Удалить «Жетон»" }));
    await waitFor(() => expect(view().queryByRole("link", { name: /^Жетон/ })).toBeNull());
  });

  it("adds a template from a preset", async () => {
    const { platform, project } = await openSaved();
    fireEvent.click(view().getByRole("button", { name: "Шаблон" }));
    fireEvent.click(screen.getByRole("button", { name: /Заклинание/ }));
    await waitFor(async () => {
      const saved = await platform.projects.load(project.id);
      expect(saved?.templates.map((c) => c.name)).toHaveLength(1);
    });
  });

  it("closes the new template dialog with Escape", async () => {
    await openSaved();
    fireEvent.click(view().getByRole("button", { name: "Шаблон" }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
