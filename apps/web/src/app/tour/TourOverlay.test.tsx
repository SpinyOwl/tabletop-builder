import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, Link, RouterProvider } from "react-router";
import { I18nProvider } from "../../i18n/I18nProvider";
import { TourOverlay } from "./TourOverlay";
import { useCommands } from "../commands";
import { useTour } from "./tourStore";
import { readTourProgress } from "./tourProgress";
import type { Tour } from "./types";

function Page({ mark }: { mark: string }) {
  return (
    <>
      <div data-tour={mark}>{mark}</div>
      <Link to="/play">play</Link>
      <TourOverlay />
    </>
  );
}

function renderPages() {
  const router = createMemoryRouter(
    ["/", "/deck", "/play"].map((path) => ({
      path,
      element: <Page mark={path === "/" ? "home" : path.slice(1)} />,
    })),
  );
  render(
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  return router;
}

const tour: Tour = {
  id: "test",
  steps: [
    { id: "intro", title: "app.title", text: "tour.export.text", keys: { export: "app.export" } },
    { id: "home", target: "home", title: "tour.next", text: "app.tagline" },
    {
      id: "deck",
      route: (c) => `/${c.page}`,
      target: "deck",
      title: "tour.done",
      text: "app.tagline",
    },
    {
      id: "play",
      target: "home",
      title: "tour.close",
      text: "app.tagline",
      advanceOnRoute: /^\/play$/,
    },
    {
      id: "gone",
      route: (c) => c.missing,
      target: "home",
      title: "app.later",
      text: "app.tagline",
    },
    { id: "end", target: "nowhere", title: "app.ok", text: "app.tagline" },
  ],
};

function start(from = 0) {
  act(() => useTour.getState().start(tour, { from, context: { page: "deck" } }));
}

const title = () => screen.findByRole("heading", { level: 2 });

afterEach(() => {
  cleanup();
  useTour.setState({ active: null });
  localStorage.clear();
});

describe("TourOverlay", () => {
  it("draws nothing while no tour runs", () => {
    renderPages();
    expect(screen.queryByTestId("tour")).toBeNull();
  });

  it("shows a step with its progress and moves with the buttons and arrows", async () => {
    renderPages();
    start();
    expect((await title()).textContent).toBe("Tabletop Builder");
    expect(screen.getByText("Шаг 1 из 6")).toBeTruthy();
    expect(screen.getByText(/кнопка «Экспорт» или Ctrl\+P/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Далее" }));
    expect((await title()).textContent).toBe("Далее");
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(await screen.findByText("Шаг 1 из 6")).toBeTruthy();
  });

  it("opens the step's route before highlighting its element", async () => {
    const router = renderPages();
    start(2);
    expect((await title()).textContent).toBe("Готово");
    expect(router.state.location.pathname).toBe("/deck");
  });

  it("moves a try-it step on once the person opens the page it asks for", async () => {
    renderPages();
    start(3);
    expect(await screen.findByRole("button", { name: "Пропустить шаг" })).toBeTruthy();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("Шаг 4 из 6")).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "play" }));
    // Step 5 has no route in the context, so the tour lands on step 6.
    await waitFor(() => expect(useTour.getState().active?.index).toBe(5));
  });

  it("passes over a step with no route in the context", async () => {
    renderPages();
    start(4);
    await waitFor(() => expect(useTour.getState().active?.index).toBe(5));
  });

  it("passes over a step whose element never shows up and finishes the tour", async () => {
    renderPages();
    start(5);
    await act(() => new Promise((done) => setTimeout(done, 3200)));
    expect(useTour.getState().active).toBeNull();
    expect(readTourProgress("test")).toEqual({ state: "done" });
  }, 6000);

  it("asks the app to show a hidden target, once", async () => {
    let runs = 0;
    useCommands
      .getState()
      .set("test", [{ id: "view.panel", menu: "view", label: "", run: () => runs++ }]);
    renderPages();
    act(() =>
      useTour.getState().start({
        id: "reveal",
        steps: [
          {
            id: "panel",
            target: "panel",
            reveal: "view.panel",
            title: "app.title",
            text: "app.tagline",
          },
        ],
      }),
    );
    await waitFor(() => expect(runs).toBe(1));
    await act(() => new Promise((done) => setTimeout(done, 300)));
    expect(runs).toBe(1);
    useCommands.getState().remove("test");
  });

  it("stops on Esc and remembers the step", async () => {
    renderPages();
    start(1);
    await title();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("tour")).toBeNull();
    expect(readTourProgress("test")).toEqual({ state: "stopped", step: 1 });
  });
});
