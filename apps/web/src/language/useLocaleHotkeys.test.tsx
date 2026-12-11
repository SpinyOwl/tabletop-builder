import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { usePreviewLocale } from "../state/previewLocale";
import { renderApp } from "../test/renderApp";

afterEach(() => {
  cleanup();
  localStorage.clear();
  act(() => usePreviewLocale.setState({ chosen: null }));
});

const pressed = () =>
  screen
    .getAllByRole("button", { pressed: true })
    .map((b) => b.textContent)
    .filter((text) => /^[A-Z]{2}$/.test(text ?? ""));

describe("language keys", () => {
  it("steps through the languages with Alt+L and Alt+Shift+L", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Spells", "deck");
    project.locales = ["en", "ru", "de"];
    await platform.projects.save(project);
    renderApp(`/p/${project.id}/d/${project.decks[0]!.id}`, platform);
    await screen.findByText("6 карт из 3 строк");
    expect(pressed()).toEqual(["EN"]);
    fireEvent.keyDown(window, { key: "l", code: "KeyL", altKey: true });
    await waitFor(() => expect(pressed()).toEqual(["RU"]));
    fireEvent.keyDown(window, { key: "L", code: "KeyL", altKey: true, shiftKey: true });
    fireEvent.keyDown(window, { key: "L", code: "KeyL", altKey: true, shiftKey: true });
    await waitFor(() => expect(pressed()).toEqual(["DE"]));
  });
});
