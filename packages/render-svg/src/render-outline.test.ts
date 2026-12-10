import { describe, expect, it } from "vitest";
import { createComponent, createGroup, createNode, parseRichText } from "@ttb/core";
import { createContext, type TextOutliner } from "./context";
import { toSvgString } from "./el";
import { renderComponentSvg } from "./render";

const text = createNode({
  type: "text",
  content: parseRichText("Fire **ball** :zz:"),
  box: { w: 50, h: 20, fit: "none" },
});
const card = createComponent("card", { face: createGroup([text]) });
const render = (outline?: TextOutliner) =>
  toSvgString(renderComponentSvg(card, "face", createContext({ target: "print", outline })));

describe("text outlines", () => {
  it("draws text runs as paths at their place when an outliner is given", () => {
    const calls: [string, number][] = [];
    const out = render((t, font) => {
      calls.push([t, font.weight]);
      return "M0 0L1 1Z";
    });
    expect(out).not.toContain("<text");
    expect(out).toContain('<path d="M0 0L1 1Z"/>');
    expect(calls).toEqual([
      ["Fire", 400],
      ["ball", 700],
    ]);
  });

  it("keeps <text> for runs the outliner can't draw", () => {
    const out = render((t) => (t === "Fire" ? "M0 0Z" : undefined));
    expect(out).toContain("<text");
    expect(out).toContain(">ball</tspan>");
    expect(out).not.toContain(">Fire</tspan>");
  });

  it("keeps <text> without an outliner", () => {
    expect(render()).toContain(">Fire</tspan>");
  });
});
