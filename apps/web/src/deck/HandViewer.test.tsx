import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function dealHand() {
  const platform = createMemoryPlatform();
  const project = createProject("Spells", "deck");
  await platform.projects.save(project);
  renderApp(`/p/${project.id}/d/${project.decks[0]!.id}`, platform);
  await screen.findByText("6 карт из 3 строк");
  fireEvent.click(screen.getByRole("button", { name: "Раздать руку" }));
  return screen.getByRole("dialog", { name: "Рука" });
}

const handOf = (dialog: HTMLElement) =>
  within(dialog)
    .getAllByRole("button")
    .filter((b) => b.classList.contains("hand-card"))
    .map((b) => b.getAttribute("aria-label"));

describe("deal a hand", () => {
  it("deals five cards and repeats a hand by its seed", () => {
    return dealHand().then((dialog) => {
      expect(handOf(dialog)).toHaveLength(5);
      expect(within(dialog).getByText("5 карт из 6")).toBeTruthy();
      const seed = within(dialog).getByLabelText("Сид");
      fireEvent.change(seed, { target: { value: "42" } });
      const first = handOf(dialog);
      fireEvent.click(within(dialog).getByRole("button", { name: "Раздать ещё" }));
      expect((seed as HTMLInputElement).value).not.toBe("42");
      fireEvent.change(seed, { target: { value: "42" } });
      expect(handOf(dialog)).toEqual(first);
    });
  });

  it("deals as many cards as asked, up to the deck", async () => {
    const dialog = await dealHand();
    const size = within(dialog).getByLabelText("Карт в руке");
    fireEvent.change(size, { target: { value: "2" } });
    expect(handOf(dialog)).toHaveLength(2);
    fireEvent.change(size, { target: { value: "50" } });
    expect(handOf(dialog)).toHaveLength(6);
    expect([...handOf(dialog)].sort()).toEqual([
      "Fireball",
      "Fireball",
      "Heal",
      "Heal",
      "Heal",
      "Ice wall",
    ]);
  });

  it("opens a dealt card large; Esc closes the card, then the hand", async () => {
    const dialog = await dealHand();
    const name = handOf(dialog)[0]!;
    fireEvent.click(within(dialog).getAllByRole("button", { name })[0]!);
    expect(screen.getByRole("dialog", { name })).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Рука" })).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Рука" })).toBeNull();
  });
});
