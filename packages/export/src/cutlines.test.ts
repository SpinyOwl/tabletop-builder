import { describe, expect, it } from "vitest";
import { createNode, createProject, type Template } from "@ttb/core";
import { cardCuts, sheetCuts } from "./cutlines";
import { translate } from "./matrix";
import { withParts } from "./parts";
import { planExport, type ExportCard } from "./plan";

const profile = { locales: [], fileNamePattern: "{{Name}}" };

function heroCards(edit?: (hero: Template) => void) {
  const project = createProject("Heroes", "dial");
  edit?.(project.templates[0]!);
  const set = planExport(project, { kind: "project" }, profile, "2026-12-10").sets[0]!;
  const cards = withParts(set).cards;
  return { base: cards[0]!, part: cards[3]!, cards };
}

const plainCard = (template: Partial<Template>): ExportCard => {
  const project = createProject("Spells", "deck");
  const c = project.templates[0]!;
  return {
    template: { ...c, ...template },
    scope: {
      project,
      index: 1,
      copy: 1,
      total: 1,
      date: "",
      req: { locale: "en", fallback: "en" },
    },
    name: "x",
  };
};

describe("cut lines of a print item", () => {
  it("cuts a plain card along its rounded trim outline", () => {
    const cuts = cardCuts(plainCard({ width: 63, height: 88, radius: 3 }));
    expect(cuts).toEqual([expect.objectContaining({ kind: "cut", matrix: [1, 0, 0, 1, 0, 0] })]);
    expect(cuts[0]!.d).toMatch(/^M3 0H60A3 3/);
  });

  it("follows the template shape", () => {
    const [hex] = cardCuts(
      plainCard({ width: 40, height: 46, shape: { kind: "hex", orientation: "pointy" } }),
    );
    expect(hex!.d).toBe("M20 0L40 11.5L40 34.5L20 46L0 34.5L0 11.5Z");
  });

  it("cuts the base with its window and the pivot hole of the dial", () => {
    const { base } = heroCards();
    const [outline, hole, window] = cardCuts(base);
    expect(outline!.d).toMatch(/^M3 0H60/);
    // Brad: a 3 mm hole centred on the pivot (31.5, 59).
    expect(hole).toEqual({
      kind: "cut",
      d: "M0 1.5A1.5 1.5 0 1 0 3 1.5A1.5 1.5 0 1 0 0 1.5Z",
      matrix: translate(30, 57.5),
    });
    expect(window).toMatchObject({ kind: "cut", d: expect.stringMatching(/^M1 0H8A1 1/) });
  });

  it("cuts a separate part along its own shape, with the same hole", () => {
    const { part } = heroCards();
    const [outline, hole, ...rest] = cardCuts(part);
    expect(outline).toEqual({
      kind: "cut",
      d: "M0 22A22 22 0 1 0 44 22A22 22 0 1 0 0 22Z",
      matrix: translate(0, 0),
    });
    expect(hole!.matrix).toEqual(translate(20.5, 20.5));
    expect(rest).toEqual([]);
  });

  it("sizes the hole by the chosen fastener", () => {
    const grommet = heroCards((hero) => {
      const joint = hero.joints[0]!;
      if (joint.type === "rotate") joint.fastener = { kind: "grommet" };
    });
    expect(cardCuts(grommet.base)[1]!.d).toMatch(/^M0 2.5A2.5 2.5/);
    const glued = heroCards((hero) => {
      const joint = hero.joints[0]!;
      if (joint.type === "rotate") joint.fastener = { kind: "none" };
    });
    expect(cardCuts(glued.base).map((c) => c.d)).not.toContainEqual(
      expect.stringMatching(/^M0 1.5A/),
    );
    expect(cardCuts(glued.part)).toHaveLength(1);
  });

  it("adds dieline layers as cuts or scores, moved by their groups", () => {
    const fold = createNode({
      type: "dieline",
      d: "M0 0H10",
      kind: "fold",
      transform: { x: 2, y: 3, rotate: 0, scaleX: 1, scaleY: 1 },
    });
    const cut = createNode({ type: "dieline", d: "M0 0V5", kind: "cut" });
    const hidden = createNode({ type: "dieline", d: "M0 0V9", kind: "cut", visible: false });
    const group = createNode({
      type: "group",
      children: [fold, cut, hidden],
      transform: { x: 10, y: 20, rotate: 0, scaleX: 1, scaleY: 1 },
    });
    const card = plainCard({});
    card.template.face = { ...card.template.face, children: [group] };
    expect(cardCuts(card).slice(1)).toEqual([
      { kind: "score", d: "M0 0H10", matrix: translate(12, 23) },
      { kind: "cut", d: "M0 0V5", matrix: translate(10, 20) },
    ]);
  });

  it("cuts holes along their shape", () => {
    const hole = createNode({
      type: "hole",
      w: 6,
      h: 4,
      shape: { kind: "ellipse" },
      transform: { x: 5, y: 7, rotate: 0, scaleX: 1, scaleY: 1 },
    });
    const card = plainCard({});
    card.template.face = { ...card.template.face, children: [hole] };
    const [, cut] = cardCuts(card);
    expect(cut).toEqual({ kind: "cut", d: expect.stringMatching(/^M/), matrix: translate(5, 7) });
  });

  it("falls back to the part's box when its outline node is gone", () => {
    const { part } = heroCards((hero) => {
      hero.parts[0]!.outline = "missing";
    });
    expect(cardCuts(part)[0]!.d).toBe("M0 0L44 0L44 44L0 44Z");
  });
});

describe("cut lines of a sheet", () => {
  it("places every item's lines at its spot on the sheet", () => {
    const { cards } = heroCards();
    const sheet = {
      paper: { width: 210, height: 297 },
      trim: { width: 44, height: 44 },
      bleed: 3,
      columns: 2,
      rows: 1,
      placements: [
        { item: 3, column: 0, row: 0, x: 10, y: 10 },
        { item: 4, column: 1, row: 0, x: 60, y: 10 },
        { item: 99, column: 0, row: 1, x: 0, y: 0 },
      ],
    };
    const cuts = sheetCuts(sheet, cards);
    expect(cuts.map((c) => c.matrix)).toEqual([
      translate(10, 10),
      translate(30.5, 30.5),
      translate(60, 10),
      translate(80.5, 30.5),
    ]);
  });

  it("has none on the tiles of a large board or on its assembly page", () => {
    const { cards } = heroCards();
    const sheet = {
      paper: { width: 210, height: 297 },
      trim: { width: 63, height: 88 },
      bleed: 3,
      columns: 1,
      rows: 1,
      placements: [{ item: 0, column: 0, row: 0, x: 10, y: 10 }],
    };
    expect(sheetCuts(sheet, cards)).toHaveLength(3);
    expect(sheetCuts({ ...sheet, assembly: { tiles: [], scale: 0.5 } }, cards)).toEqual([]);
  });
});
