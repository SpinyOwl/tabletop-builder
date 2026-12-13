import { describe, expect, it } from "vitest";
import { createGroup, createProject, plyStack, updatePly } from "@ttb/core";
import { createContext, toSvgString } from "@ttb/render-svg";
import { cardCuts } from "./cutlines";
import { printPages } from "./duplex";
import { imposeSheets } from "./imposition";
import { pageSvg } from "./pageSvg";
import { planExport } from "./plan";
import { materialSet, printPieces, setMaterials } from "./plies";

const profile = { locales: [], fileNamePattern: "{{Name}}" };

/** The sample hero deck: each hero card is layered Backing / Health dial / Base. */
function heroes(edit?: (project: ReturnType<typeof createProject>) => void) {
  const project = createProject("Heroes", "dial");
  edit?.(project);
  return planExport(project, { kind: "project" }, profile, "2026-12-13").sets[0]!;
}

describe("printing layered cards", () => {
  it("prints each layer with a body as a piece, then the separate parts", () => {
    const withBack = (p: ReturnType<typeof createProject>) => {
      for (const t of p.templates) t.back = createGroup([], "Back");
    };
    const cards = printPieces(heroes(withBack)).cards;
    expect(cards.slice(0, 3).map((c) => [c.name, c.piece?.code])).toEqual([
      ["Knight-Backing", "1·1"],
      ["Knight-Base", "1·3"],
      ["Knight-Health dial", "1·4"],
    ]);
    expect(cards).toHaveLength(9);
    const [backing, base, part] = cards;
    expect(backing!.back).toBeDefined();
    expect(base!.back).toBeUndefined();
    expect(base!.plies).toMatchObject({ kind: "only", bleed: base!.template.bleed });
    expect(base!.mechanics).toEqual({ kind: "base" });
    expect(part!.mechanics).toMatchObject({ kind: "part" });
  });

  it("cuts a layer's own holes only", () => {
    const [backing, base] = printPieces(heroes()).cards;
    const holes = (card: typeof base) => cardCuts(card!).filter((c) => c.d.startsWith("M1 0H8"));
    expect(holes(base)).toHaveLength(1);
    expect(holes(backing)).toHaveLength(0);
  });

  it("splits pieces by material and leaves a spacer blank", () => {
    const set = printPieces(
      heroes((p) => {
        const hero = p.templates.find((t) => t.plies.length)!;
        const backing = plyStack(hero)[0]!.ply.id;
        updatePly(hero, backing, { material: "board", print: "none" });
      }),
    );
    expect(setMaterials(set)).toEqual(["board", "paper"]);
    const board = materialSet(set, "board").cards;
    expect(board.map((c) => c.piece)).toEqual([
      { material: "board", code: "1·1", blank: true },
      { material: "board", code: "2·1", blank: true },
      { material: "board", code: "3·1", blank: true },
    ]);
  });

  it("prints piece codes in the bleed of the sheet", () => {
    const { cards } = printPieces(heroes());
    const settings = { paper: { width: 210, height: 297 }, orientation: "portrait" as const };
    const { sheets } = imposeSheets(
      cards.map((c) => c.template),
      { ...settings, margin: 5, gap: 0, bleed: 3, packing: "grid", tiling: undefined } as never,
    );
    const page = printPages(sheets, { enabled: false } as never)[0]!;
    const svg = toSvgString(
      pageSvg(page, cards, createContext({ target: "print" }), { cropMarks: true, pageIndex: 0 }),
    );
    expect(svg).toContain(">1·1</text>");
  });
});
