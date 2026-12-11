import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { createComponent } from "@ttb/core";
import { I18nProvider } from "../../i18n/I18nProvider";
import { useKeymap } from "../../keymap/keymapStore";
import { PlayButton } from "./PlayButton";

afterEach(() => {
  cleanup();
  useKeymap.getState().replaceAll({});
});

function renderButton() {
  const component = createComponent("card", { name: "Dial" });
  component.joints.push({ id: "j1" } as never);
  const router = createMemoryRouter(
    [{ path: "*", element: <PlayButton projectId="p1" component={component} /> }],
    { initialEntries: ["/p/p1/c/x"] },
  );
  render(
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  return router;
}

describe("Play key", () => {
  it("opens Play with the chosen key and names it in the tooltip", () => {
    const router = renderButton();
    expect(screen.getByRole("button", { name: "Играть" }).title).toBe(
      "Покрутить части, как на столе (F5)",
    );
    act(() => useKeymap.getState().setKeys("editor.play", ["F6"]));
    expect(screen.getByRole("button", { name: "Играть" }).title).toBe(
      "Покрутить части, как на столе (F6)",
    );
    fireEvent.keyDown(window, { key: "F5", code: "F5" });
    expect(router.state.location.pathname).toBe("/p/p1/c/x");
    fireEvent.keyDown(window, { key: "F6", code: "F6" });
    expect(router.state.location.pathname).not.toBe("/p/p1/c/x");
  });
});
