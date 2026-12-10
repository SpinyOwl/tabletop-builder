import { describe, expect, it, vi } from "vitest";
import { createComponent, createGroup, createNode, createProject } from "@ttb/core";
import type { ExportSet } from "@ttb/export";
import type { HtmlEngine } from "@ttb/render-html";
import { cardContext, createContext, renderComponentSvg, toSvgString } from "@ttb/render-svg";
import { drawHtmlBlocks, hasHtml, htmlFontQueries } from "./htmlBlocks";

const project = createProject("p");
project.markups.push({ id: "mk", name: "Card", html: "<b>{{$index}}</b>", folder: undefined });
project.fonts.push({ family: "Hand", source: "upload", weight: 400, style: "normal" });
const html = createNode({ type: "html", w: 10, h: 10, markup: "mk" });
const htmlCard = createComponent("card", { face: createGroup([html]) });
const plain = createComponent("card", { face: createGroup([]) });
const scope = (index: number) => ({
  project,
  index,
  copy: 1,
  total: 2,
  date: "",
  req: { locale: "en", fallback: "en" },
});
const sets: ExportSet[] = [
  {
    locale: "en",
    cards: [1, 2].map((i) => ({
      component: plain,
      scope: scope(i),
      back: { component: htmlCard, side: "face" as const },
      name: `c${i}`,
    })),
  },
];

function fakeEngine(): HtmlEngine {
  return {
    addFonts: vi.fn(() => Promise.resolve()),
    render: vi.fn((r) =>
      Promise.resolve({
        content: { tag: "g", attrs: { "data-html": r.html }, children: [] },
        overflow: false,
      }),
    ),
  };
}

describe("export HTML blocks", () => {
  it("finds html nodes on either side", () => {
    expect(hasHtml([plain])).toBe(false);
    expect(hasHtml([plain, htmlCard])).toBe(true);
  });

  it("asks for every bundled family and the project's fonts", () => {
    const families = new Set(htmlFontQueries(project).map((q) => q.family));
    expect(families).toContain("Hand");
    expect(families.size).toBeGreaterThan(2);
  });

  it("draws the blocks of every card before the export renders", async () => {
    const engine = fakeEngine();
    const fonts = [{ family: "Noto Sans", weight: 400, italic: false, bytes: new Uint8Array() }];
    const blocks = await drawHtmlBlocks(project, sets, createContext(), fonts, engine);
    expect(engine.addFonts).toHaveBeenCalledWith(fonts);
    expect(engine.render).toHaveBeenCalledTimes(2);
    const ctx = cardContext({ ...createContext(), htmlBlock: blocks.lookup }, scope(2));
    const svg = toSvgString(renderComponentSvg(htmlCard, "face", ctx));
    expect(svg).toContain("&lt;b&gt;2&lt;/b&gt;");
  });
});
