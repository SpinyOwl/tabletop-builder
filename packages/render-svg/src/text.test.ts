import { describe, expect, it } from "vitest";
import { createNode, KeywordSchema, parseRichText, type TextNode } from "@ttb/core";
import { createContext, resolveTemplate, type TextMeasurer } from "./context";
import { layoutText } from "./text";

const haste = KeywordSchema.parse({
  name: "Haste",
  names: { ru: "Спешка" },
  style: { bold: true, color: "#c00" },
});

/** Every character is 0.5 × size wide: easy arithmetic. */
const mono: TextMeasurer = (text, font) => text.length * 0.5 * font.size;

function textNode(markup: string, w: number, h: number, extra: Partial<TextNode> = {}): TextNode {
  return createNode({
    type: "text",
    box: { w, h, fit: "none" },
    content: parseRichText(markup),
    textStyle: {
      font: "X",
      size: 2,
      weight: 400,
      fill: "#000",
      align: "start",
      valign: "top",
      lineHeight: 1,
      letterSpacing: 0,
    },
    ...extra,
  }) as TextNode;
}

describe("layoutText", () => {
  const ctx = createContext({ measure: mono });

  it("wraps words to the box width", () => {
    // "aaaa" = 4 mm, space = 1 mm at size 2.
    const l = layoutText(textNode("aaaa bbbb cccc", 10, 10), ctx);
    expect(l.lines.map((line) => line.map((i) => (i.kind === "text" ? i.text : "")))).toEqual([
      ["aaaa", "bbbb"],
      ["cccc"],
    ]);
    expect(l.overflow).toBe(false);
  });

  it("puts icons inline at font size", () => {
    const l = layoutText(textNode("Gain :fire:", 20, 5), ctx);
    expect(l.lines[0]!.map((i) => i.kind)).toEqual(["text", "icon"]);
    expect(l.lines[0]![1]).toMatchObject({ x: 5, w: 2 });
  });

  it("resolves fields, including markup inside the value", () => {
    const c = createContext({
      measure: mono,
      resolveField: (n) => (n === "Text" ? "Deal **4** :fire:" : undefined),
    });
    const l = layoutText(textNode("{{Text}} {{Missing}}", 100, 5), c);
    const items = l.lines[0]!;
    expect(items.map((i) => (i.kind === "text" ? i.text : `:${i.code}:`))).toEqual([
      "Deal",
      "4",
      ":fire:",
      "{{Missing}}",
    ]);
    expect(items[1]).toMatchObject({ style: { bold: true } });
  });

  it("styles keywords", () => {
    const c = createContext({
      measure: mono,
      keywords: new Map([["Haste", haste]]),
    });
    const l = layoutText(textNode("{{keyword:Haste}}", 100, 5), c);
    expect(l.lines[0]![0]).toMatchObject({
      text: "Haste",
      style: { color: "#c00" },
      keyword: true,
    });
  });

  it("draws a keyword under its name in the card's language", () => {
    const c = createContext({
      measure: mono,
      keywords: new Map([
        ["Haste", haste],
        ["Спешка", haste],
      ]),
      locale: "ru",
    });
    const l = layoutText(textNode("{{keyword:Haste}}", 100, 5), c);
    expect(l.lines[0]![0]).toMatchObject({ text: "Спешка", keyword: true });
  });

  it("inserts translated phrases and keeps unknown keys visible", () => {
    const c = createContext({
      measure: mono,
      translate: (key) => (key === "ui.attack" ? "Атака" : undefined),
    });
    const l = layoutText(textNode("{{t:ui.attack}} {{t:ui.none}}", 100, 5), c);
    expect(l.lines[0]!.map((i) => (i.kind === "text" ? i.text : i.code))).toEqual([
      "Атака",
      "{{t:ui.none}}",
    ]);
  });

  it("shrinks to fit with fit=shrink", () => {
    const n = textNode("aaaa bbbb cccc dddd", 10, 2, {});
    n.box.fit = "shrink";
    const l = layoutText(n, ctx);
    expect(l.size).toBeLessThan(2);
    expect(l.overflow).toBe(false);
  });

  it("centres lines", () => {
    const n = textNode("aa", 10, 5);
    n.textStyle.align = "center";
    expect(layoutText(n, ctx).lines[0]![0]!.x).toBe(4);
  });

  it("flags overflow without fit", () => {
    expect(layoutText(textNode("aaaa bbbb cccc", 10, 2), ctx).overflow).toBe(true);
  });
});

describe("resolveTemplate", () => {
  it("replaces known fields, trimming spaces, and keeps unknown ones", () => {
    const c = createContext({ resolveField: (n) => (n === "Cost" ? "3" : undefined) });
    expect(resolveTemplate("{{ Cost }} / {{Cost}} / {{Other}}", c)).toBe("3 / 3 / {{Other}}");
  });
});
