import { describe, expect, it } from "vitest";
import { markupOutline, stylesheetOutline } from "./codeOutline";

describe("markupOutline", () => {
  it("nests elements and names them by id or classes", () => {
    const html =
      '<div class="card big"><h1 id="t">{{row.Name}}</h1><img src="a.png"><p>x</p></div>';
    expect(markupOutline(html).map((e) => [e.label, e.depth])).toEqual([
      ["div.card.big", 0],
      ["h1#t", 1],
      ["img", 1],
      ["p", 1],
    ]);
  });

  it("points at each opening tag and skips comments", () => {
    const html = '<!-- <b> --><section data-x=">">\n  <span/></section>';
    const [section, span] = markupOutline(html);
    expect(html.slice(section!.start, section!.end)).toBe('<section data-x=">">');
    expect(span).toMatchObject({ label: "span", depth: 1 });
  });
});

describe("stylesheetOutline", () => {
  it("lists rules and @-blocks with their depth, ignoring comments", () => {
    const css =
      "/* a { */\n.card { color: red; }\n@media print {\n  .card,\n  .back { margin: 0 }\n}";
    const entries = stylesheetOutline(css);
    expect(entries.map((e) => [e.label, e.depth])).toEqual([
      [".card", 0],
      ["@media print", 0],
      [".card, .back", 1],
    ]);
    expect(css.slice(entries[2]!.start, entries[2]!.end)).toBe(".card,\n  .back");
  });
});
