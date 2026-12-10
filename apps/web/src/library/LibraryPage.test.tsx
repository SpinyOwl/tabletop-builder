import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject, writeProjectFolder } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("library", () => {
  it("draws the first component of each project as its thumbnail", async () => {
    const platform = createMemoryPlatform();
    await platform.projects.save(createProject("Spells", "deck"));
    const { container } = renderApp("/", platform);
    expect(await screen.findByText("Spells")).toBeTruthy();
    await waitFor(() => expect(container.querySelector(".thumb svg")).toBeTruthy());
  });

  it("offers presets when empty and creates a deck project", async () => {
    const { router, platform } = renderApp();
    expect(await screen.findByRole("heading", { level: 1, name: "Проекты" })).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: /Колода/ }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(screen.getByLabelText("Название"), { target: { value: "Spells" } });
    fireEvent.click(screen.getByRole("button", { name: "Создать" }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/p\/p_/));
    expect(dialog.isConnected).toBe(false);
    const [summary] = await platform.projects.list();
    expect(summary).toMatchObject({ name: "Spells", decks: 1 });
  });

  it("opens the demo project", async () => {
    const { router, platform } = renderApp();
    fireEvent.click(await screen.findByRole("button", { name: /Открыть демо/ }));
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/p\/p_/));
    expect(await platform.projects.list()).toHaveLength(1);
  });

  it("lists saved projects and deletes one", async () => {
    const platform = createMemoryPlatform();
    await platform.projects.save(createProject("Alpha"));
    renderApp("/", platform);
    expect(await screen.findByText("Alpha")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Действия с «Alpha»" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Удалить" }));
    await waitFor(() => expect(screen.queryByText("Alpha")).toBeNull());
    expect(await platform.projects.list()).toEqual([]);
  });

  it("opens a project folder and shows the folder on its card", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("From disk");
    const folder = (await platform.folders!.pick())!;
    const files = writeProjectFolder(project, new Map(), { name: "test", version: "0" });
    await platform.folders!.write(folder, { write: files, remove: [] });
    platform.folders!.pick = async () => folder;
    const { router } = renderApp("/", platform);
    fireEvent.click(await screen.findByRole("button", { name: "Открыть папку" }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/p/${project.id}`));
    await router.navigate("/");
    expect(await screen.findByText(`папка «${folder.name}»`)).toBeTruthy();
  });

  describe("where projects live in folders", () => {
    function folderPlatform() {
      const memory = createMemoryPlatform();
      return { ...memory, capabilities: { ...memory.capabilities, projectsInFolders: true } };
    }

    it("lists an opened folder among the recent ones and reopens it", async () => {
      const platform = folderPlatform();
      const project = createProject("From disk");
      const folder = (await platform.folders!.pick())!;
      const files = writeProjectFolder(project, new Map(), { name: "test", version: "0" });
      await platform.folders!.write(folder, { write: files, remove: [] });
      platform.folders!.pick = async () => folder;
      const { router } = renderApp("/", platform);
      fireEvent.click(await screen.findByRole("button", { name: "Открыть папку" }));
      await waitFor(() => expect(router.state.location.pathname).toBe(`/p/${project.id}`));
      await router.navigate("/");
      expect(await screen.findByRole("heading", { name: "Недавние папки" })).toBeTruthy();
      expect(await platform.projects.list()).toEqual([]);
      fireEvent.click(screen.getByRole("button", { name: /^From disk/ }));
      await waitFor(() => expect(router.state.location.pathname).toBe(`/p/${project.id}`));
    });

    it("marks a folder gone from disk and removes it from the list", async () => {
      const platform = folderPlatform();
      const folder = { id: "/games/market", name: "market" };
      localStorage.setItem(
        "ttb.recentFolders",
        JSON.stringify([
          { folder, projectId: "p1", name: "Market", openedAt: "2026-12-01T10:00:00Z" },
        ]),
      );
      renderApp("/", platform);
      expect(await screen.findByText("папка не найдена")).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Убрать «Market» из списка" }));
      await waitFor(() => expect(screen.queryByText("Market")).toBeNull());
    });
  });
});
