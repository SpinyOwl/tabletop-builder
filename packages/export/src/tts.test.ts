import { describe, expect, it } from "vitest";
import { atlasJson, atlasLayout } from "./atlas";
import { toPixels } from "./pixels";
import { ttsSheets } from "./tts";

const poker = { width: 63, height: 88 };

describe("toPixels", () => {
  it("converts mm at a dpi", () => {
    expect(toPixels(poker, 300)).toEqual({ width: 744, height: 1039 });
  });
});

describe("ttsSheets", () => {
  it("keeps a hidden-card cell and a 2 × 2 minimum", () => {
    expect(ttsSheets(1, poker, 300)[0]).toMatchObject({ columns: 2, rows: 2, cards: [0] });
    expect(ttsSheets(12, poker, 300)[0]).toMatchObject({ columns: 10, rows: 2 });
  });

  it("starts a new sheet after 69 cards and keeps images under 4096 px", () => {
    const sheets = ttsSheets(70, poker, 300);
    expect(sheets.map((s) => s.cards.length)).toEqual([69, 1]);
    const [first] = sheets;
    expect(first!.cell.width * first!.columns).toBeLessThanOrEqual(4096);
    expect(first!.cell.height * first!.rows).toBeLessThanOrEqual(4096);
  });
});

describe("atlas", () => {
  it("packs cards in a near-square grid and describes frames as JSON", () => {
    const atlas = atlasLayout(["a", "b", "c"], poker, 100);
    expect(atlas).toMatchObject({ columns: 2, rows: 2, cell: { width: 248, height: 346 } });
    expect(atlas.frames[2]).toEqual({ name: "c", x: 0, y: 346, w: 248, h: 346 });
    const json = JSON.parse(atlasJson(atlas, "deck.png"));
    expect(json.meta).toEqual({ image: "deck.png", size: { w: 496, h: 692 }, scale: "1" });
    expect(json.frames.b.frame).toEqual({ x: 248, y: 0, w: 248, h: 346 });
  });
});
