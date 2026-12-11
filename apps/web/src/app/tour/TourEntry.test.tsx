import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../../test/layout";
import { renderApp } from "../../test/renderApp";
import { readTourProgress, writeTourProgress } from "./tourProgress";
import { useTour } from "./tourStore";

beforeAll(stubLayoutApis);

beforeEach(() => localStorage.removeItem("ttb:tour"));

afterEach(() => {
  cleanup();
  act(() => useTour.setState({ active: null, finished: null }));
  localStorage.clear();
});

function helpMenu() {
  fireEvent.click(screen.getByRole("button", { name: "Меню" }));
  return within(screen.getByRole("menu", { name: "Меню" })).getByRole("group", {
    name: "Справка",
  });
}

describe("tour entry points", () => {
  it("welcomes a first-time visitor and remembers a skip", async () => {
    renderApp("/");
    const welcome = await screen.findByRole("dialog", {
      name: "Добро пожаловать в Tabletop Builder",
    });
    fireEvent.click(within(welcome).getByRole("button", { name: "Пропустить" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(readTourProgress("main")).toEqual({ state: "skipped" });
  });

  it("starts the tour over a new demo project", async () => {
    const { router, platform } = renderApp("/");
    fireEvent.click(await screen.findByRole("button", { name: "Начать тур" }));
    await waitFor(() => expect(useTour.getState().active?.index).toBe(0));
    const [demo] = await platform.projects.list();
    expect(router.state.location.pathname).toBe(`/p/${demo!.id}`);
    expect(useTour.getState().active?.context.deck).toBeTruthy();
  });

  it("doesn't welcome someone who already has projects", async () => {
    const platform = createMemoryPlatform();
    await platform.projects.save(createProject("Мой", "deck"));
    renderApp("/", platform);
    await screen.findByText("Мой");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("restarts from Help and reuses the demo it made", async () => {
    writeTourProgress("main", { state: "skipped" });
    const { platform, router } = renderApp("/");
    await screen.findByRole("heading", { name: "Проекты" });
    fireEvent.click(within(helpMenu()).getByRole("menuitem", { name: "Обучающий тур" }));
    await waitFor(() => expect(useTour.getState().active).not.toBeNull());
    act(() => {
      useTour.getState().next();
      useTour.getState().next();
      useTour.getState().stop();
    });
    fireEvent.click(within(helpMenu()).getByRole("menuitem", { name: "Продолжить тур (шаг 3)" }));
    await waitFor(() => expect(useTour.getState().active?.index).toBe(2));
    const { template } = useTour.getState().active!.context;
    await waitFor(() => expect(router.state.location.pathname).toMatch(`/c/${template}`));
    expect(await platform.projects.list()).toHaveLength(1);
  });

  it("offers to delete the demo once the tour is done", async () => {
    const platform = createMemoryPlatform();
    const demo = createProject("Демо", "deck");
    await platform.projects.save(demo);
    const { router } = renderApp(`/p/${demo.id}`, platform);
    await screen.findByRole("complementary", { name: "Проект" });
    act(() => useTour.setState({ finished: { tourId: "main", context: { project: demo.id } } }));
    const dialog = await screen.findByRole("dialog", { name: "Тур пройден" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Удалить демо" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    await waitFor(async () => expect(await platform.projects.list()).toHaveLength(0));
  });
});

describe("screen tours", () => {
  it("start from the view bar's ? and Help on a screen that has one", async () => {
    writeTourProgress("main", { state: "skipped" });
    const platform = createMemoryPlatform();
    const project = createProject("Колода", "deck");
    await platform.projects.save(project);
    renderApp(`/p/${project.id}/d/${project.decks[0]!.id}`, platform);
    fireEvent.click(await screen.findByRole("button", { name: "Обзор этого экрана" }));
    await waitFor(() => expect(useTour.getState().active?.tour.id).toBe("screen.deck"));
    act(() => useTour.getState().stop());
    fireEvent.click(within(helpMenu()).getByRole("menuitem", { name: "Обзор этого экрана" }));
    await waitFor(() => expect(useTour.getState().active?.tour.id).toBe("screen.deck"));
  });

  it("tour the project overview too", async () => {
    writeTourProgress("main", { state: "skipped" });
    const platform = createMemoryPlatform();
    const project = createProject("Колода", "deck");
    await platform.projects.save(project);
    renderApp(`/p/${project.id}`, platform);
    await screen.findByRole("complementary", { name: "Проект" });
    fireEvent.click(screen.getByRole("button", { name: "Обзор этого экрана" }));
    await waitFor(() => expect(useTour.getState().active?.tour.id).toBe("screen.overview"));
  });
});
