import { describe, expect, it } from "vitest";
import { buildResourceTree, createProject } from "@ttb/core";
import { Square } from "lucide-react";
import { filterItems, resourceRows, type PaletteItem } from "./paletteItems";

const item = (label: string, group: PaletteItem["group"] = "resources"): PaletteItem => ({
  key: label,
  label,
  group,
  icon: Square,
  run: () => undefined,
});

describe("palette items", () => {
  it("lists resources once, without categories or deck links", () => {
    const rows = resourceRows(buildResourceTree(createProject("Spells", "deck")));
    expect(rows.map((r) => r.ref?.kind)).toEqual(["deck", "component", "table", "printProfile"]);
  });

  it("matches every word in any order, prefix matches first", () => {
    const items = [item("Red fire card"), item("Fire bolt"), item("Ice wall")];
    expect(filterItems(items, "fire").map((i) => i.label)).toEqual(["Fire bolt", "Red fire card"]);
    expect(filterItems(items, "card red").map((i) => i.label)).toEqual(["Red fire card"]);
    expect(filterItems(items, "  ")).toHaveLength(3);
  });

  it("lists cards, then resources, then commands", () => {
    const items = [item("Undo", "commands"), item("Fire bolt"), item("Heal", "cards")];
    expect(filterItems(items, "").map((i) => i.label)).toEqual(["Heal", "Fire bolt", "Undo"]);
  });
});
