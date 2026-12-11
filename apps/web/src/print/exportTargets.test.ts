import { describe, expect, it } from "vitest";
import { addVariant, createTemplate, createProject } from "@ttb/core";
import { defaultTarget, parseTarget, targetOptions, targetValue } from "./exportTargets";

const project = createProject("p", "deck");
const deck = project.decks[0]!;

describe("export targets", () => {
  it("round-trips a target through its select value", () => {
    const target = { kind: "deck", id: deck.id } as const;
    expect(parseTarget(project, targetValue(target))).toEqual(target);
  });

  it("falls back to the whole project for unknown values", () => {
    expect(parseTarget(project, "deck:nope")).toEqual({ kind: "project" });
    expect(parseTarget(project, null)).toEqual({ kind: "project" });
  });

  it("offers decks first and the project last", () => {
    const options = targetOptions(project, "All");
    expect(options[0]!.label).toBe(deck.name);
    expect(options[0]!.template?.id).toBe(deck.template);
    expect(options.at(-1)).toEqual({ value: "project", label: "All", group: "project" });
    expect(defaultTarget(project)).toEqual({ kind: "deck", id: deck.id });
  });

  it("offers every template on its own, but not variants", () => {
    const p = createProject("p", "deck");
    p.templates.push(createTemplate("board", { id: "map", name: "Map" }));
    addVariant(p, "map", "Map at night");
    const labels = targetOptions(p, "All").map((o) => o.label);
    expect(labels).toContain("Map");
    expect(labels).not.toContain("Map at night");
  });
});
