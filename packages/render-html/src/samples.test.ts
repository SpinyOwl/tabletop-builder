import { describe, expect, it } from "vitest";
import { createProject, expandDeck } from "@ttb/core";
import { cardContext, createContext, renderComponentSvg, type SvgEl } from "@ttb/render-svg";
import { HtmlBlocks } from "./blocks";
import type { HtmlEngine, HtmlRenderRequest, LayoutBox } from "./engine/types";

const NO_LAYOUT: LayoutBox = { x: 0, y: 0, width: 0, height: 0, runs: [], children: [] };

/** The bundled samples go through bindings and the sanitiser without problems. */
describe("HTML samples", () => {
  const project = createProject("Samples", "html");
  const requests: HtmlRenderRequest[] = [];
  const engine: HtmlEngine = {
    addFonts: () => Promise.resolve(),
    render: (r) => {
      requests.push(r);
      return Promise.resolve({
        content: { tag: "g", attrs: {}, children: [] } as SvgEl,
        overflow: false,
        layout: NO_LAYOUT,
      });
    },
  };
  const blocks = new HtmlBlocks(project, engine);
  const base = createContext({ target: "print", htmlBlock: blocks.lookup });
  const req = { locale: "en", fallback: "en" };

  it("prepares every card of both decks and the hero", async () => {
    for (const deck of project.decks) {
      const cards = expandDeck(project, deck, req).cards;
      const table = project.tables.find((t) => t.id === deck.table);
      for (const card of cards) {
        const scope = {
          project,
          table,
          row: card.row,
          index: card.index,
          copy: card.copy,
          total: cards.length,
          date: "",
          req,
        };
        renderComponentSvg(card.component, "face", cardContext(base, scope));
      }
    }
    const hero = project.components.find((c) => c.name === "Hero")!;
    const scope = { project, index: 1, copy: 1, total: 1, date: "", req };
    renderComponentSvg(hero, "face", cardContext(base, scope));
    await blocks.drawPending();
    expect(blocks.issues).toEqual([]);
    const html = requests.map((r) => r.html);
    const fireball = html.find((h) => h.includes("Fireball"))!;
    expect(fireball.match(/class="pip"/g)).toHaveLength(3);
    expect(fireball).toContain("band fire");
    expect(fireball).toContain("×2");
    expect(html.find((h) => h.includes("Frost ray"))).not.toContain("×1");
    expect(html.some((h) => h.includes("Aria") && h.includes(">5<"))).toBe(true);
    expect(html.filter((h) => h.includes('class="token"'))).toHaveLength(4);
    expect(html.some((h) => h.includes('class="token">5<'))).toBe(true);
  });
});
