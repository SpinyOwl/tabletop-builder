import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(cleanup);

async function open(path: (p: Project) => string, prepare?: (p: Project) => void) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  prepare?.(project);
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/${path(project)}`, platform);
  return { project, platform };
}

describe("export command", () => {
  it("opens the print profile set to the open deck", async () => {
    const { project } = await open((p) => `d/${p.decks[0]!.id}`);
    fireEvent.click(await screen.findByRole("button", { name: "Экспорт" }));
    const targets = await screen.findByRole("navigation", { name: "Что печатать" });
    const current = within(targets).getByRole("button", { current: true });
    expect(current).toBe(within(targets).getByRole("button", { name: project.decks[0]!.name }));
  });

  it("makes a print profile on Ctrl+P when the project has none", async () => {
    const { project, platform } = await open(
      () => "",
      (p) => void (p.printProfiles = []),
    );
    await screen.findByRole("button", { name: "Экспорт" });
    fireEvent.keyDown(window, { key: "p", ctrlKey: true });
    expect(await screen.findByRole("navigation", { name: "Что печатать" })).toBeTruthy();
    await waitFor(async () =>
      expect((await platform.projects.load(project.id))?.printProfiles).toHaveLength(1),
    );
  });
});
