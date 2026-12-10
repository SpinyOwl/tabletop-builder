import { describe, expect, it } from "vitest";
import { createComponent, createGroup, createNode, type Markup } from "@ttb/core";
import { createContext, renderComponentSvg, toSvgString, type SvgEl } from "@ttb/render-svg";
import { HtmlBlocks, type HtmlProject } from "./blocks";
import type { HtmlEngine, HtmlRenderRequest, LayoutBox } from "./engine/types";

const NO_LAYOUT: LayoutBox = { x: 0, y: 0, width: 0, height: 0, runs: [], children: [] };

function fakeEngine(overflow = false) {
  const calls: HtmlRenderRequest[] = [];
  const engine: HtmlEngine = {
    addFonts: () => Promise.resolve(),
    render: (request) => {
      calls.push(request);
      const content: SvgEl = { tag: "g", attrs: { "data-html": request.html }, children: [] };
      return Promise.resolve({ content, overflow, layout: NO_LAYOUT });
    },
  };
  return { engine, calls };
}

const markup: Markup = { id: "mk1", name: "Card", html: "<b>{{Name}}</b>", folder: undefined };
const project: HtmlProject = { markups: [markup], stylesheets: [], assets: [] };
const node = createNode({ type: "html", w: 20, h: 10, markup: "mk1" });
const card = createComponent("card", { width: 20, height: 10, face: createGroup([node]) });

const ctxFor = (blocks: HtmlBlocks, name: string) =>
  createContext({
    target: "print",
    htmlBlock: blocks.lookup,
    resolveField: (f) => (f === "Name" ? name : undefined),
  });
const draw = (blocks: HtmlBlocks, name: string) =>
  toSvgString(renderComponentSvg(card, "face", ctxFor(blocks, name)));

describe("HtmlBlocks", () => {
  it("draws blocks in a second pass and reuses equal ones", async () => {
    const { engine, calls } = fakeEngine();
    const blocks = new HtmlBlocks(project, engine);
    expect(draw(blocks, "A")).not.toContain("data-html");
    draw(blocks, "B");
    draw(blocks, "A");
    expect(blocks.pendingCount).toBe(2);
    await blocks.drawPending();
    expect(calls.map((c) => c.html)).toEqual([
      '<div class="ttb-root"><b>A</b></div>',
      '<div class="ttb-root"><b>B</b></div>',
    ]);
    expect(calls[0]).toMatchObject({ width: 20, height: 10 });
    expect(calls[0]!.idPrefix).toMatch(/^h[0-9a-f]+_$/);
    expect(draw(blocks, "A")).toContain("&lt;b&gt;A&lt;/b&gt;");
    expect(blocks.pendingCount).toBe(0);
  });

  it("reports a missing markup, markup issues and overflow", async () => {
    const { engine } = fakeEngine(true);
    const bad: HtmlProject = {
      ...project,
      markups: [{ ...markup, html: "<script>x</script>{{Name}}" }],
    };
    const blocks = new HtmlBlocks(bad, engine);
    draw(blocks, "A");
    await blocks.drawPending();
    const lost = new HtmlBlocks({ ...project, markups: [] }, engine);
    draw(lost, "A");
    expect(blocks.issues.map((i) => i.issue.kind)).toEqual(["droppedTag", "overflow"]);
    expect(lost.issues).toEqual([
      { node: node.id, markup: "mk1", issue: { kind: "missingMarkup", detail: "mk1" } },
    ]);
  });

  it("reports engine errors and keeps going", async () => {
    const engine: HtmlEngine = {
      addFonts: () => Promise.resolve(),
      render: () => Promise.reject(new Error("boom")),
    };
    const blocks = new HtmlBlocks(project, engine);
    draw(blocks, "A");
    await blocks.drawPending();
    expect(blocks.issues[0]!.issue).toEqual({ kind: "engineError", detail: "Error: boom" });
  });

  it("follows project edits and shows only the current content's issues", async () => {
    const { engine } = fakeEngine();
    const bad = { ...markup, html: "<script>x</script>{{Name}}" };
    const blocks = new HtmlBlocks({ ...project, markups: [bad] }, engine);
    draw(blocks, "A");
    expect(blocks.currentIssues(node.id).map((i) => i.issue.kind)).toEqual(["droppedTag"]);
    blocks.setProject(project);
    draw(blocks, "A");
    expect(blocks.currentIssues(node.id)).toEqual([]);
    expect(blocks.issues).toHaveLength(1);
  });

  it("places markup issues at their tag and overflow at the tag that spills", async () => {
    const layout: LayoutBox = {
      ...NO_LAYOUT,
      width: 20,
      height: 3,
      runs: [{ text: "A", x: 0, y: 0, width: 4, height: 4 }],
    };
    const engine: HtmlEngine = {
      addFonts: () => Promise.resolve(),
      render: () =>
        Promise.resolve({ content: { tag: "g", attrs: {}, children: [] }, overflow: true, layout }),
    };
    const html = "<script>x</script>\n<b>{{Name}}</b>";
    const blocks = new HtmlBlocks({ ...project, markups: [{ ...markup, html }] }, engine);
    draw(blocks, "A");
    await blocks.drawPending();
    draw(blocks, "A");
    expect(blocks.currentIssues(node.id).map((i) => [i.issue.kind, i.issue.at])).toEqual([
      ["droppedTag", 0],
      ["overflow", 19],
    ]);
  });

  it("locates the source tag a point of the node's drawing shows, once drawn", async () => {
    const layout: LayoutBox = {
      ...NO_LAYOUT,
      width: 20,
      height: 10,
      runs: [{ text: "A", x: 0, y: 0, width: 4, height: 4 }],
    };
    const engine: HtmlEngine = {
      addFonts: () => Promise.resolve(),
      render: () =>
        Promise.resolve({
          content: { tag: "g", attrs: {}, children: [] },
          overflow: false,
          layout,
        }),
    };
    const blocks = new HtmlBlocks(project, engine);
    draw(blocks, "A");
    expect(blocks.locate(node.id, { x: 1, y: 1 })).toBeUndefined();
    await blocks.drawPending();
    draw(blocks, "A");
    expect(blocks.locate(node.id, { x: 1, y: 1 })).toBe(0);
    expect(blocks.locate("other", { x: 1, y: 1 })).toBeUndefined();
  });
});
