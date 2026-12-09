import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(cleanup);

async function openResources(prepare?: (project: Project) => void) {
  const platform = createMemoryPlatform();
  const project = createProject("Ashes");
  prepare?.(project);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/resources`, platform);
  await screen.findByRole("heading", { name: "Ресурсы" });
  const saved = async () => (await platform.projects.load(project.id)) as Project;
  return { saved };
}

describe("resources page", () => {
  it("reports an unknown project", async () => {
    renderApp("/p/p_missing/resources");
    expect(await screen.findByText("Проект не найден.")).toBeTruthy();
  });

  it("adds, edits, retypes and deletes a variable", async () => {
    const { saved } = await openResources();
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
    const { saved } = await openResources((p) => {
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
