import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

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

  it("adds a deck with its template and table", async () => {
    await openSaved();
    expect(screen.getByText("Колод нет.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "+ Колода" }));
    const links = await screen.findAllByRole("link", { name: /Колода 1/ });
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      expect.stringMatching(/\/c\//),
      expect.stringMatching(/\/c\//),
    ]);
    expect(screen.getByText(/строк: \d+ · шаблон/)).toBeTruthy();
  });

  it("adds and deletes a component", async () => {
    await openSaved();
    fireEvent.click(screen.getByRole("button", { name: "+ Жетон" }));
    expect(await screen.findByRole("link", { name: "Жетон" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Удалить" }));
    await waitFor(() => expect(screen.queryByRole("link", { name: "Жетон" })).toBeNull());
  });
});
