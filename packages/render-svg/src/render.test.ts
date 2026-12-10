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

describe("renderComponentSvg", () => {
  it("uses mm with bleed in the viewBox", () => {
    const out = svg(card([]));
    expect(out).toContain('width="69mm"');
    expect(out).toContain('viewBox="-3 -3 69 94"');
  });

  it("renders shapes with transforms", () => {
    const out = svg(
      card([
        createNode({
          type: "rect",
          w: 10,
          h: 5,
          style: { fill: "#f00", radius: 1 },
          transform: { x: 2, y: 3, rotate: 0, scaleX: 1, scaleY: 1 },
        }),
      ]),
    );
    expect(out).toContain('<g transform="translate(2 3)"');
    expect(out).toContain('<rect width="10" height="5" rx="1" fill="#f00"/>');
  });

  it("shows an HTML block as a dashed frame in the editor only", () => {
    const c = card([createNode({ type: "html", w: 20, h: 10 })]);
    expect(svg(c, createContext({ target: "editor" }))).toContain('data-pending="html"');
    expect(svg(c, createContext({ target: "print" }))).not.toContain("data-pending");
  });

  it("draws an HTML block from the engine's drawing when it is ready", () => {
    const c = card([createNode({ type: "html", w: 20, h: 10 })]);
    const htmlBlock = () => ({ tag: "path", attrs: { d: "M0 0" }, children: [] });
    const out = svg(c, createContext({ target: "print", htmlBlock }));
    expect(out).toContain('<path d="M0 0"/>');
  });

  it("filters nodes by export flags", () => {
    const guide = createNode({
      type: "rect",
      w: 1,
      h: 1,
      name: "guide",
      export: { print: true, digital: true, guide: true, lowInk: true },
    });
    const heavy = createNode({
      type: "rect",
      w: 2,
      h: 2,
      export: { print: true, digital: true, guide: false, lowInk: false },
    });
    const c = card([guide, heavy]);
    expect(svg(c, createContext({ target: "editor" }))).toContain(guide.id);
    const print = svg(c, createContext({ target: "print" }));
    expect(print).not.toContain('width="1"');
    expect(print).toContain('width="2"');
    expect(svg(c, createContext({ target: "print", variant: "lowInk" }))).not.toContain(
      'width="2"',
    );
  });

  it("binds text and repeat count to data", () => {
    const ctx = createContext({
      target: "print",
      resolveField: (n) => ({ Name: "Fireball", Power: "3" })[n],
    });
    const name = createNode({
      type: "text",
      box: { w: 40, h: 8, fit: "none" },
      bind: { text: { kind: "template", template: "{{Name}}" } },
    });
    const pips = createNode({
      type: "repeat",
      child: createNode({ type: "ellipse", w: 2, h: 2, style: { fill: "#000" } }),
      bind: { count: { kind: "template", template: "{{Power}}" } },
    });
    const out = svg(card([name, pips]), ctx);
    expect(out).toContain(">Fireball</tspan>");
    expect(out.match(/<ellipse/g)).toHaveLength(3);
  });

  it("cuts windows with subtract masks", () => {
    const hole = createNode({ type: "ellipse", w: 10, h: 10, style: { fill: "#000" } });
    const face = createNode({
      type: "rect",
      w: 63,
      h: 88,
      style: { fill: "#fff" },
      mask: hole.id,
      maskMode: "subtract",
    });
    const out = svg(card([face, hole]), createContext({ target: "print" }));
    expect(out).toContain("<mask");
    expect(out).toMatch(/mask="url\(#m_n_/);
    // The mask shape itself is not drawn outside the mask.
    expect(out.match(/<ellipse/g)).toHaveLength(1);
  });

  it("adds effect filters", () => {
    const n = createNode({
      type: "rect",
      w: 5,
      h: 5,
      effects: [{ type: "shadow", dx: 0.5, dy: 0.5, blur: 1, color: "#000" }],
    });
    expect(svg(card([n]))).toContain("<feDropShadow");
  });

  it("escapes text", () => {
    const n = createNode({
      type: "text",
      box: { w: 50, h: 10, fit: "none" },
      content: parseRichText("a<b & c"),
    });
    expect(svg(card([n]))).toContain("a&lt;b");
  });
});
