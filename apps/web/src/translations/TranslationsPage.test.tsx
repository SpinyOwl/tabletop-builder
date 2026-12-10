import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// jsdom has no layout; the virtual list needs a viewport to render rows into.
beforeEach(() => {
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(600);
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(800);
});

async function openTranslations() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells");
  project.locales = ["en", "ru"];
  project.defaultLocale = "en";
  project.tables.push({
    id: "t",
    name: "Spells",
    key: "name",
    columns: [{ id: "name", name: "Name", type: "text", translatable: true }],
    rows: [
      { id: "r1", cells: { name: { en: "Fire", ru: "Огонь" } } },
      { id: "r2", cells: { name: "Ice" } },
    ],
    source: { kind: "local" },
    trash: [],
  });
  project.variables = { title: { type: "text", value: "Wizards" } };
  await platform.projects.save(project);
  const { router } = renderApp(`/p/${project.id}/translations`, platform);
  const saved = async () => (await platform.projects.load(project.id)) as Project;
  return { saved, router, project };
}

describe("translations tab", () => {
  it("lists every project text with its source text", async () => {
    await openTranslations();
    expect(await screen.findByText("Spells › Fire › Name")).toBeTruthy();
    expect(screen.getByText("Spells › Ice › Name")).toBeTruthy();
    expect(screen.getByText("title")).toBeTruthy();
    expect(screen.getByText("3 из 3")).toBeTruthy();
  });

  it("writes a translation into the variable", async () => {
    const { saved } = await openTranslations();
    const field = await screen.findByLabelText("title (RU)");
    fireEvent.change(field, { target: { value: "Волшебники" } });
    fireEvent.blur(field);
    await waitFor(async () =>
      expect((await saved()).variables.title!.value).toEqual({ en: "Wizards", ru: "Волшебники" }),
    );
  });

  it("filters to untranslated texts and by search", async () => {
    await openTranslations();
    fireEvent.click(await screen.findByText("Без перевода: 2"));
    expect(screen.queryByText("Spells › Fire › Name")).toBeNull();
    expect(screen.getByText("2 из 3")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Найти текст"), { target: { value: "ice" } });
    expect(screen.getByText("1 из 3")).toBeTruthy();
  });

  it("opens the table row a text lives in", async () => {
    const { router, project } = await openTranslations();
    fireEvent.click(await screen.findByText("Spells › Ice › Name"));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/p/${project.id}/t/t`));
    await waitFor(() =>
      expect(document.querySelector('tr[aria-selected="true"]')?.textContent).toContain("Ice"),
    );
  });
});
