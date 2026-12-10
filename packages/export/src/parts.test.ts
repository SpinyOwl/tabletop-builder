import { describe, expect, it } from "vitest";
import { createProject } from "@ttb/core";
import { createContext, renderComponentSvg, toSvgString } from "@ttb/render-svg";
import { planExport } from "./plan";
import { partComponent, withParts } from "./parts";

const profile = { locales: [], fileNamePattern: "{{Name}}" };

function heroSet() {
  const project = createProject("Heroes", "dial");
  const plan = planExport(project, { kind: "project" }, profile, "2026-12-10");
  return { project, set: plan.sets[0]! };
}

describe("print with moving parts", () => {
  it("prints each card as its base, then each separate part at its own size", () => {
    const { set } = heroSet();
    const printed = withParts(set);
    expect(printed.cards.map((c) => c.name)).toEqual([
      "Knight",
      "Rogue",
      "Mage",
      "Knight-Health dial",
      "Rogue-Health dial",
      "Mage-Health dial",
    ]);
    expect(printed.cards[0]!.mechanics).toEqual({ kind: "base" });
    const part = printed.cards[3]!;
    expect(part).toMatchObject({ mechanics: { kind: "part" } });
    expect(part.back).toBeUndefined();
    expect([part.component.width, part.component.height]).toEqual([44, 44]);
  });

  it("leaves cards without separate parts as they are", () => {
    const project = createProject("Spells", "deck");
    const set = planExport(project, { kind: "project" }, profile, "2026-12-10").sets[0]!;
    expect(withParts(set)).toBe(set);
    const hero = heroSet();
    hero.project.components[0]!.parts[0]!.separate = false;
    const again = planExport(hero.project, { kind: "project" }, profile, "2026-12-10").sets[0]!;
    expect(withParts(again).cards).toHaveLength(3);
  });

  it("moves the part and its pivot to the corner of its own box", () => {
    const { project } = heroSet();
    const card = project.components[0]!;
    const part = card.parts[0]!;
    const moved = partComponent(card, part, { x: 9.5, y: 37, w: 44, h: 44 });
    expect(moved.joints[0]).toMatchObject({ pivot: { x: 22, y: 22 } });
    const svg = toSvgString(
      renderComponentSvg(
        moved,
        "face",
        createContext({ mechanics: { kind: "part", part: part.id } }),
      ),
    );
    expect(svg).toContain("<ellipse");
    expect(svg).not.toContain("Turn the dial");
  });
});
