import { describe, expect, it } from "vitest";
import { createComponent, createGroup, createNode, parseRichText } from "@ttb/core";
import { createContext } from "./context";
import { toSvgString } from "./el";
import { renderComponentSvg } from "./render";

function card(children: Parameters<typeof createGroup>[0]) {
  return createComponent("card", { width: 63, height: 88, bleed: 3, face: createGroup(children) });
}

const svg = (c: ReturnType<typeof card>, ctx = createContext()) =>
  toSvgString(renderComponentSvg(c, "face", ctx));

describe("icons and text on path", () => {
  it("draws built-in icons as vector paths in the text colour", () => {
    const n = createNode({
      type: "text",
      box: { w: 50, h: 10, fit: "none" },
      content: parseRichText("Gain :fire: :nope:"),
    });
    const out = svg(card([n]));
    expect(out).toMatch(
      /<path d="M12 2c1 4[^"]*" fill="#1b1b1f" transform="translate\([^)]*\) scale\(0\.146\)" data-icon="fire"/,
    );
    expect(out).toContain('data-icon="nope"');
  });

  it("lays text along a sibling path", () => {
    const arc = createNode({
      type: "path",
      d: "M0 10 Q 25 0 50 10",
      export: { print: true, digital: true, guide: true, lowInk: true },
    });
    const label = createNode({
      type: "text",
      box: { w: 50, h: 5, fit: "none" },
      content: parseRichText("Round label"),
      onPath: arc.id,
    });
    label.textStyle.align = "center";
    const out = svg(card([arc, label]), createContext({ target: "print" }));
    expect(out).toContain(`<path id="tp_${label.id}" d="M0 10 Q 25 0 50 10"/>`);
    expect(out).toContain(
      `<textPath href="#tp_${label.id}" startOffset="50%" text-anchor="middle">`,
    );
    // The guide arc itself is not printed.
    expect(out).not.toMatch(/<path d="M0 10/);
  });
});
