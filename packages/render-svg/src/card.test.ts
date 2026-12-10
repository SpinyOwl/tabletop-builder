import { describe, expect, it } from "vitest";
import { createComponent, createGroup, createNode, createProject, type CardScope } from "@ttb/core";
import { cardContext } from "./card";
import { createContext } from "./context";
import { toSvgString } from "./el";
import { renderComponentSvg } from "./render";

function scope(): CardScope {
  const project = createProject("Spells", "deck");
  project.assets.push({ id: "sha1", name: "fire.png", mime: "image/png", size: 1, kind: "image" });
  const table = project.tables[0]!;
  return {
    project,
    table,
    row: table.rows[0],
    index: 1,
    copy: 1,
    total: 3,
    date: "2026-12-09",
    req: { locale: "en", fallback: "en" },
  };
}

function render(children: Parameters<typeof createGroup>[0]) {
  const base = createContext({ target: "print", assetHref: (id) => `blob:${id}` });
  const card = createComponent("card", { width: 63, height: 88, face: createGroup(children) });
  return toSvgString(renderComponentSvg(card, "face", cardContext(base, scope())));
}

describe("cardContext", () => {
  it("fills text from the row and system fields", () => {
    const text = createNode({
      type: "text",
      box: { w: 60, h: 8, fit: "none" },
      bind: { text: { kind: "template", template: "{{Name}} {{$index}}/{{$total}}" } },
    });
    const out = render([text]);
    expect(out).toContain(">Fireball</tspan>");
    expect(out).toContain(">1/3</tspan>");
  });

  it("sets bound colours and numbers, and hides nodes by condition", () => {
    const rect = createNode({
      type: "rect",
      w: 10,
      h: 5,
      style: { fill: "#000" },
      bind: {
        "style.fill": { kind: "template", template: "#c33" },
        w: { kind: "template", template: "{{Cost}}" },
      },
    });
    const hidden = createNode({
      type: "ellipse",
      w: 2,
      h: 2,
      bind: {
        visible: {
          kind: "when",
          combine: "and",
          conditions: [{ field: "Cost", op: "lt", value: 3 }],
        },
      },
    });
    const out = render([rect, hidden]);
    expect(out).toContain('width="3"');
    expect(out).toContain('fill="#c33"');
    expect(out).not.toContain("<ellipse");
  });

  it("finds bound images by file name", () => {
    const image = createNode({
      type: "image",
      w: 10,
      h: 10,
      bind: { asset: { kind: "template", template: "fire.png" } },
    });
    expect(render([image])).toContain('href="blob:sha1"');
  });
});
