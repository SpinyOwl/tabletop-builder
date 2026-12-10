import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { stubLayoutApis } from "../test/layout";
import { renderApp } from "../test/renderApp";

beforeAll(stubLayoutApis);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

async function play(query = "") {
  const platform = createMemoryPlatform();
  const project = createProject("Heroes", "dial");
  await platform.projects.save(project);
  const card = project.components[0]!;
  renderApp(`/p/${project.id}/play/${card.id}${query}`, platform);
  await screen.findByRole("heading", { name: "Knight" });
  return { project, card };
}

const health = () => screen.getByRole("status", { name: "Health dial" }).textContent;

describe("play mode", () => {
  it("starts the dial at the hero's health, steps it and keeps it per card", async () => {
    const { project, card } = await play();
    expect(health()).toBe("9");
    fireEvent.click(screen.getByRole("button", { name: "Шаг вперёд" }));
    expect(health()).toBe("10");
    const key = `ttb.play.${project.id}.${card.id}.${project.tables[0]!.rows[0]!.id}`;
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual({ [card.joints[0]!.id]: 10 });

    fireEvent.keyDown(screen.getByLabelText("Игра"), { key: "ArrowDown" });
    fireEvent.keyDown(screen.getByLabelText("Игра"), { key: "ArrowDown" });
    expect(health()).toBe("8");
    fireEvent.click(screen.getByRole("button", { name: /Сбросить/ }));
    expect(health()).toBe("9");
    expect(localStorage.getItem(key)).toBeNull();
  });

  it("steps through the deck's heroes", async () => {
    await play();
    fireEvent.click(screen.getByRole("button", { name: "Следующая карта" }));
    expect(await screen.findByRole("heading", { name: "Rogue" })).toBeTruthy();
    expect(health()).toBe("6");
  });

  it("opens the card of a given row", async () => {
    const platform = createMemoryPlatform();
    const project = createProject("Heroes", "dial");
    await platform.projects.save(project);
    const mage = project.tables[0]!.rows[2]!.id;
    renderApp(`/p/${project.id}/play/${project.components[0]!.id}?row=${mage}`, platform);
    expect(await screen.findByRole("heading", { name: "Mage" })).toBeTruthy();
    expect(health()).toBe("4");
  });
});
