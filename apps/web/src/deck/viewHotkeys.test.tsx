import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { useKeymap } from "../keymap/keymapStore";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
  useKeymap.getState().replaceAll({});
});

async function open(path: (p: Project) => string) {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/${path(project)}`, platform);
  const saved = async () => (await platform.projects.load(project.id)) as Project;
  return { project, saved };
}

const tile = (name: string) => within(screen.getByRole("listbox")).getByRole("option", { name });

describe("deck and viewer keys from the keymap", () => {
  it("changes copies with a rebound key and names it in the card menu", async () => {
    await open((p) => `d/${p.decks[0]!.id}`);
    await screen.findByText("6 карт из 3 строк");
    act(() => useKeymap.getState().setKeys("deck.copyMore", ["]"]));
    fireEvent.keyDown(tile("Heal ×3"), { key: "+", code: "Equal", shiftKey: true });
    expect(tile("Heal ×3")).toBeTruthy();
    fireEvent.keyDown(tile("Heal ×3"), { key: "]", code: "BracketRight" });
    expect(await screen.findByRole("option", { name: "Heal ×4" })).toBeTruthy();
    fireEvent.contextMenu(tile("Heal ×4"));
    const more = screen.getByRole("menuitem", { name: /Добавить копию|ещё/i });
    expect(more.textContent).toContain("]");
  });

  it("opens a card with Space and closes it with Esc", async () => {
    await open((p) => `d/${p.decks[0]!.id}`);
    await screen.findByText("6 карт из 3 строк");
    fireEvent.keyDown(tile("Heal ×3"), { key: " ", code: "Space" });
    expect(screen.getByRole("dialog", { name: "Heal" })).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape", code: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("Esc in a viewer's text field", () => {
  it("still closes the hand", async () => {
    await open((p) => `d/${p.decks[0]!.id}`);
    await screen.findByText("6 карт из 3 строк");
    fireEvent.click(screen.getByRole("button", { name: "Раздать руку" }));
    const hand = screen.getByRole("dialog", { name: "Рука" });
    fireEvent.keyDown(within(hand).getByLabelText("Сид"), { key: "Escape", code: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Рука" })).toBeNull();
  });
});
