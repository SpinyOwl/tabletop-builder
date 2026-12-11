import { describe, expect, it } from "vitest";
import { KeywordSchema, type Asset, type Binding, type Stylesheet } from "@ttb/core";
import type { MarkupContext, MarkupSources } from "./context";
import { BASE_CSS, prepareMarkup } from "./prepare";

const fields: Record<string, string> = {
  Name: "Fire <ball>",
  Text: "Deal **4** :fire: damage. {{keyword:Haste}}",
  Color: "red; background: url(http://evil)",
  Level: "3",
  Rare: "true",
  Art: "dragon.png",
  Evil: "https://evil.example/x.png",
};

const asset = (id: string, name: string): Asset => ({
  id,
  name,
  mime: "image/png",
  size: 1,
  kind: "image",
  folder: undefined,
});

function context(overrides: Partial<MarkupContext> = {}): MarkupContext {
  return {
    resolveField: (name) => fields[name],
    translate: (key) => (key === "type.spell" ? "Spell" : undefined),
    evaluate: (b: Binding) => (b.kind === "expr" ? (fields[b.expr] ?? b.expr) : undefined),
    icons: new Map([["fire", "a-fire"]]),
    keywords: new Map([["Haste", KeywordSchema.parse({ name: "Haste", style: { italic: true } })]]),
    assetHref: (id) => `data:image/png;base64,${id}`,
    ...overrides,
  };
}

const sheet = (name: string, css: string): Stylesheet => ({
  id: name,
  name,
  css,
  folder: undefined,
});
const sources: MarkupSources = {
  assets: [asset("a-fire", "fire.svg"), asset("a-dragon", "dragon.png")],
  stylesheets: [sheet("base", ".card{border-color:{{Color}};background:url(assets/dragon.png)}")],
};

const prepare = (html: string, ctx = context(), vars?: Record<string, string>) =>
  prepareMarkup(html, sources, ctx, vars);

describe("prepareMarkup", () => {
  it("wraps the body in a root block and starts the CSS with base rules", () => {
    const out = prepare("<p>x</p>");
    expect(out.html).toBe('<div class="ttb-root"><p>x</p></div>');
    expect(out.css).toEqual([BASE_CSS]);
    expect(out.issues).toEqual([]);
  });

  it("fills fields escaped, translations and keeps unknown placeholders", () => {
    const out = prepare("<h1>{{Name}}</h1><i>{{t:type.spell}}</i><b>{{Missing}}</b>");
    expect(out.html).toContain("<h1>Fire &lt;ball&gt;</h1>");
    expect(out.html).toContain("<i>Spell</i>");
    expect(out.html).toContain("<b>{{Missing}}</b>");
  });

  it("turns rich text values into HTML with icons and keywords", () => {
    const out = prepare("<p>{{Text}}</p>");
    expect(out.html).toContain("Deal <b>4</b> ");
    expect(out.html).toContain(
      '<img class="ttb-icon" src="data:image/png;base64,a-fire" alt="fire">',
    );
    expect(out.html).toContain('<span class="ttb-keyword"><i>Haste</i></span>');
  });

  it("treats * and _ in markup text as plain characters but draws known :icons:", () => {
    const out = prepare("<p>2 * 3 = snake_case :fire: at 10:30:</p>");
    expect(out.html).toContain("2 * 3 = snake_case <img");
    expect(out.html).toContain("at 10:30:");
  });

  it("draws built-in icons as inline paths in the text colour", () => {
    const out = prepare("<p>:water: and :nope:</p>");
    expect(out.html).toMatch(
      /<svg class="ttb-icon" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.5/,
    );
    expect(out.html).toContain(":nope:");
    expect(out.issues).toEqual([]);
  });

  it("applies data-if and data-repeat with {{$i}}", () => {
    const out = prepare(
      '<b data-if="Rare">rare</b><b data-if="false">no</b><i data-repeat="Level">{{$i}}</i>',
    );
    expect(out.html).toContain("<b>rare</b>");
    expect(out.html).not.toContain("no</b>");
    expect(out.html).toContain("<i>1</i><i>2</i><i>3</i>");
  });

  it("keeps data-if elements when there is no card to evaluate", () => {
    const out = prepare('<b data-if="Rare">rare</b>', context({ evaluate: undefined }));
    expect(out.html).toContain("<b>rare</b>");
  });

  it("drops scripts, event handlers and non-stylesheet links", () => {
    const out = prepare(
      '<script>alert(1)</script><img src="assets/dragon.png" onerror="x()"><iframe src="x"></iframe><link rel="icon" href="x">',
    );
    expect(out.html).toBe('<div class="ttb-root"><img src="data:image/png;base64,a-dragon"></div>');
    expect(out.issues).toEqual(
      expect.arrayContaining([
        { kind: "droppedTag", detail: "script", at: 0 },
        { kind: "droppedTag", detail: "iframe", at: 68 },
        { kind: "droppedTag", detail: "link", at: 93 },
        { kind: "droppedAttribute", detail: "img onerror", at: 25 },
      ]),
    );
  });

  it("resolves images from table values and blocks external URLs, also from data", () => {
    const out = prepare('<img src="{{Art}}"><img src="{{Evil}}"><a href="javascript:x()">a</a>');
    expect(out.html).toContain('<img src="data:image/png;base64,a-dragon">');
    expect(out.html).not.toContain("evil.example");
    expect(out.html).not.toContain("javascript");
    expect(out.issues).toContainEqual({ kind: "externalResource", detail: fields.Evil, at: 19 });
  });

  it("reports images that are not in the project", () => {
    expect(prepare('<img src="assets/none.png">').issues).toEqual([
      { kind: "missingAsset", detail: "assets/none.png", at: 0 },
    ]);
  });

  it("moves <style> and linked stylesheets to css, filling values safely", () => {
    const out = prepare(
      '<link rel="stylesheet" href="styles/base.css"><style>h1{color:{{Color}}}</style><h1>x</h1>',
    );
    expect(out.html).toBe('<div class="ttb-root"><h1>x</h1></div>');
    expect(out.css).toEqual([
      BASE_CSS,
      '.card{border-color:red background: url(http://evil);background:url("data:image/png;base64,a-dragon")}'.replace(
        "url(http://evil)",
        "none",
      ),
      "h1{color:red background: none}",
    ]);
    expect(out.issues).toContainEqual({ kind: "externalResource", detail: "http://evil", at: 0 });
  });

  it("removes @import and reports missing stylesheets", () => {
    const out = prepare(
      '<style>@import url(https://fonts.x/a.css); p{}</style><link rel="stylesheet" href="styles/none.css">',
    );
    expect(out.css).toEqual([BASE_CSS, " p{}"]);
    expect(out.issues).toEqual(
      expect.arrayContaining([
        { kind: "missingStylesheet", detail: "styles/none.css", at: 54 },
        { kind: "externalResource", detail: "@import url(https://fonts.x/a.css);", at: 0 },
      ]),
    );
  });

  it("sets the node's CSS variables on the root", () => {
    const out = prepare("<p/>", context(), { "--accent": "{{Color}}", "--size": "3mm" });
    expect(out.html).toContain('style="--accent:red background: none;--size:3mm"');
  });

  it("fills style attributes without letting a value add declarations", () => {
    const out = prepare('<div style="color:{{Color}}">x</div>');
    expect(out.html).toContain('style="color:red background: none"');
  });

  it("marks source positions only when asked, never on filled-in values", () => {
    const source = '<div>\n  <p data-repeat="Level">{{Text}}</p>\n</div>';
    expect(prepare(source).html).not.toContain("data-src-pos");
    const marked = prepareMarkup(source, sources, context(), {}, { sourcePositions: true }).html;
    expect(marked).toContain('<div data-src-pos="0">');
    expect(marked.match(/<p data-src-pos="8">/g)).toHaveLength(3);
    expect(marked).toContain("Deal <b>4</b>");
  });
});
