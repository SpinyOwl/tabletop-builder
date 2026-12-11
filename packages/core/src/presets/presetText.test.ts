import { describe, expect, it } from "vitest";
import type { Component } from "../model/component";
import { addStarterDeck, createProject } from "../model/factory";
import { expandDeck } from "../data";
import { addHeroDial } from "./heroDial";
import { findComponentPreset } from "./components";
import { localizeComponent, localName } from "./presetText";

const layerNames = (c: Component) => c.face.children.map((n) => n.name);

describe("preset text", () => {
  it("keeps English names as they are and translates known ones into Russian", () => {
    expect(localName("Background", "en")).toBe("Background");
    expect(localName("Background", "ru")).toBe("Фон");
    expect(localName("My layer", "ru")).toBe("My layer");
  });

  it("writes the starter deck's columns, cards and layers in Russian", () => {
    const project = createProject("Проект", "deck", "ru");
    const [deck] = project.decks;
    const [table] = project.tables;
    const template = project.components[0]!;
    expect(deck!.name).toBe("Колода");
    expect(table!.columns.map((c) => c.name)).toEqual(["Название", "Цена", "Текст", "Копии"]);
    expect(template.name).toBe("Шаблон «Колода»");
    expect(layerNames(template)).toEqual(["Фон", "Рамка", "Название", "Цена", "Текст"]);
    const { cards, problems } = expandDeck(project, deck!, { locale: "en", fallback: "en" });
    expect(problems).toEqual([]);
    expect(cards.length).toBe(6);
  });

  it("binds the Russian starter template to the Russian columns", () => {
    const project = createProject("P", "blank");
    addStarterDeck(project, "Колода", "ru");
    const text = project.components[0]!.face.children.find((n) => n.name === "Текст");
    expect(text?.type === "text" && text.bind?.text).toEqual({
      kind: "template",
      template: "{{Текст}}",
    });
  });

  it("builds the hero dial in Russian with copies from «Копии»", () => {
    const project = createProject("P", "blank");
    addHeroDial(project, "ru");
    const [deck] = project.decks;
    const [table] = project.tables;
    expect(deck!.name).toBe("Герои");
    expect(table!.columns.find((c) => c.id === deck!.countColumn)?.name).toBe("Копии");
    expect(project.components[0]!.parts[0]!.name).toBe("Диск здоровья");
  });

  it("translates a component preset's name and layers", () => {
    const token = localizeComponent(findComponentPreset("token")!.build(), "ru");
    expect(token.name).toBe("Жетон");
  });

  it("starts board and character projects from a drawn sample in the language", () => {
    const board = createProject("P", "board", "ru").components[0]!;
    expect(board.name).toBe("Поле");
    expect(board.face.children.some((n) => n.type === "grid")).toBe(true);
    const character = createProject("P", "character", "ru").components[0]!;
    expect(character.name).toBe("Персонаж");
    expect(character.face.children.length).toBeGreaterThan(1);
  });
});
