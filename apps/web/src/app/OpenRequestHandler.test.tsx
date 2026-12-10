import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject, packProject, writeProjectFolder } from "@ttb/core";
import { createMemoryPlatform, type OpenRequest, type Platform } from "@ttb/platform";
import { GENERATOR } from "../state/files";
import { renderApp } from "../test/renderApp";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

/** Memory platform where projects live in folders; tests set its `opens`. */
function folderPlatform() {
  const memory = createMemoryPlatform();
  return { ...memory, capabilities: { ...memory.capabilities, projectsInFolders: true } };
}

/** The OS hands `request` over as soon as the app listens. */
function handOver(platform: Platform, request: OpenRequest) {
  platform.opens = {
    subscribe(listener) {
      listener(request);
      return () => undefined;
    },
  };
}

describe("open requests", () => {
  it("opens a folder passed at launch", async () => {
    const platform = folderPlatform();
    const project = createProject("From args");
    const folder = (await platform.folders!.pick())!;
    await platform.folders!.write(folder, {
      write: writeProjectFolder(project, new Map(), GENERATOR),
      remove: [],
    });
    handOver(platform, { kind: "folder", folder });
    const { router } = renderApp("/", platform);
    await waitFor(() => expect(router.state.location.pathname).toBe(`/p/${project.id}`));
  });

  it("unpacks a double-clicked .ttb into the folder next to it and opens it", async () => {
    const platform = folderPlatform();
    const beside = (await platform.folders!.pick())!;
    const project = createProject("Duel", "deck");
    const data = packProject(project, new Map(), GENERATOR);
    handOver(platform, { kind: "projectFile", name: "Duel.ttb", data, beside });
    const { router } = renderApp("/", platform);
    expect(await screen.findByRole("dialog", { name: "Открыть «Duel.ttb»" })).toBeTruthy();
    expect(await screen.findByText(/Проверено: проект «Duel»/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Распаковать и открыть" }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/p/${project.id}`));
    expect((await platform.folders!.read(beside)).has("project.json")).toBe(true);
  });

  it("does not unpack into a folder that already holds files", async () => {
    const platform = folderPlatform();
    const beside = (await platform.folders!.pick())!;
    await platform.folders!.write(beside, {
      write: new Map([["notes.txt", new Uint8Array([1])]]),
      remove: [],
    });
    const data = packProject(createProject("Duel"), new Map(), GENERATOR);
    handOver(platform, { kind: "projectFile", name: "Duel.ttb", data, beside });
    renderApp("/", platform);
    await screen.findByText(/Проверено/);
    fireEvent.click(screen.getByRole("button", { name: "Распаковать и открыть" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/уже есть файлы/);
  });

  it("explains a file that is not a project", async () => {
    const platform = folderPlatform();
    const beside = (await platform.folders!.pick())!;
    handOver(platform, {
      kind: "projectFile",
      name: "Junk.ttb",
      data: new Uint8Array([1, 2]),
      beside,
    });
    renderApp("/", platform);
    expect(await screen.findByText(/Не удалось прочитать «Junk.ttb»/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Распаковать и открыть" })).toHaveProperty(
      "disabled",
      true,
    );
  });
});
