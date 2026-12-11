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

async function openWorkbench() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  const app = renderApp(`/p/${project.id}`, platform);
  const sidebar = await screen.findByRole("complementary", { name: "Проект" });
  return { ...app, project, sidebar };
}

const sourceOf = (name: string) =>
  screen.findByLabelText<HTMLTextAreaElement>(`Исходный код: ${name}`);

describe("file as text", () => {
  it("shows a file as read-only text and goes back to its editor", async () => {
    const { router, project } = await openWorkbench();
    await router.navigate(`/p/${project.id}/src/file/project.json`);
    const text = await sourceOf("project.json");
    expect(text.readOnly).toBe(true);
    expect(JSON.parse(text.value)).toMatchObject({ name: "Spells", id: project.id });
    expect(screen.getByRole("tab", { name: /^project\.json/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Открыть в редакторе" }));
    expect(router.state.location.pathname).toBe(`/p/${project.id}/`);
  });

  it("names a resource's file after the resource and reports a missing one", async () => {
    const { router, project } = await openWorkbench();
    const template = project.templates[0]!;
    await router.navigate(`/p/${project.id}/src/c/${template.id}.json`);
    expect(JSON.parse((await sourceOf(`templates/${template.name}.json`)).value).id).toBe(
      template.id,
    );
    expect(screen.getByRole("tab", { name: new RegExp(`^${template.name}\\.json`) })).toBeTruthy();
    await router.navigate(`/p/${project.id}/src/c/gone.json`);
    expect(await screen.findByText("Файла больше нет в проекте.")).toBeTruthy();
  });

  it("switches between a table's settings and its rows", async () => {
    const { router, project } = await openWorkbench();
    const table = project.tables[0]!;
    await router.navigate(`/p/${project.id}/src/t/${table.id}.json`);
    const switcher = await screen.findByRole("group", { name: "Файлы ресурса" });
    fireEvent.click(within(switcher).getByRole("button", { name: /\.csv$/ }));
    expect(router.state.location.pathname).toBe(`/p/${project.id}/src/t/${table.id}.csv`);
    expect((await sourceOf(`tables/${table.name}.csv`)).value.split("\n")[0]).toContain(
      table.columns[0]!.name,
    );
  });
});
