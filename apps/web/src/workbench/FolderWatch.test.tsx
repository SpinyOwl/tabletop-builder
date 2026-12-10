import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createProject, writeProjectFolder } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { I18nProvider } from "../i18n/I18nProvider";
import { GENERATOR } from "../state/files";
import { renderApp } from "../test/renderApp";
import { ConflictDialog } from "./ConflictDialog";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const text = (s: string) => new TextEncoder().encode(s);

/** A project kept in a watched memory folder; `change` plays an outside edit. */
async function watchedProject() {
  const memory = createMemoryPlatform();
  const platform = { ...memory, capabilities: { ...memory.capabilities, watch: true } };
  const folders = platform.folders!;
  const project = createProject("Spells", "deck");
  const folder = (await folders.pick())!;
  await folders.write(folder, {
    write: writeProjectFolder(project, new Map(), GENERATOR),
    remove: [],
  });
  await platform.projects.save(project);
  localStorage.setItem("ttb.folderLinks", JSON.stringify({ [project.id]: folder }));
  let notify: ((paths: string[]) => void) | undefined;
  folders.watch = (_folder, onChange) => {
    notify = onChange;
    return () => (notify = undefined);
  };
  const change = async (path: string, edit: (old: string) => string) => {
    const old = new TextDecoder().decode((await folders.read(folder)).get(path));
    await folders.write(folder, { write: new Map([[path, text(edit(old))]]), remove: [] });
    act(() => notify?.([path]));
  };
  return { platform, project, change };
}

async function openFromLibrary(platform: ReturnType<typeof createMemoryPlatform>, id: string) {
  const { router } = renderApp("/", platform);
  fireEvent.click(await screen.findByText("Spells"));
  await waitFor(() => expect(router.state.location.pathname).toBe(`/p/${id}`));
  await waitFor(() => expect(document.querySelector(".workbench")).toBeTruthy());
}

describe("folder watching", () => {
  it("reloads the project after an outside edit and says so", async () => {
    const { platform, project, change } = await watchedProject();
    await openFromLibrary(platform, project.id);
    await change("project.json", (json) => json.replace('"Spells"', '"Spells v2"'));
    expect(await screen.findByText("Обновлено с диска: project.json")).toBeTruthy();
    expect(await screen.findByRole("button", { name: /Spells v2/ })).toBeTruthy();
  });

  it("offers the three ways out of a conflict", () => {
    const chosen: string[] = [];
    render(
      <I18nProvider>
        <ConflictDialog
          paths={["tables/Spells.csv"]}
          onChoose={(c) => chosen.push(c)}
          onClose={() => undefined}
        />
      </I18nProvider>,
    );
    expect(screen.getByRole("dialog", { name: "Файл изменён на диске" })).toBeTruthy();
    expect(screen.getByText("tables/Spells.csv")).toBeTruthy();
    for (const name of ["Оставить мои", "Сохранить мои копией", "Взять с диска"]) {
      fireEvent.click(screen.getByRole("button", { name }));
    }
    expect(chosen).toEqual(["mine", "copy", "disk"]);
  });
});
