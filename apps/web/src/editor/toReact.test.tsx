import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { toReact } from "./toReact";

describe("toReact", () => {
  it("maps renderer attributes to React props", () => {
    const tree = {
      tag: "text",
      attrs: {
        class: "t",
        "font-size": 4,
        "xml:space": "preserve",
        "data-id": "n1",
        fill: undefined,
      },
      children: ["Hi"],
    };
    const html = renderToStaticMarkup(<svg>{toReact(tree)}</svg>);
    expect(html).toBe(
      '<svg><text class="t" font-size="4" xml:space="preserve" data-id="n1">Hi</text></svg>',
    );
  });

  it("turns an inline style string into a style object", () => {
    const tree = { tag: "g", attrs: { style: "mix-blend-mode: multiply; --x: 1;" }, children: [] };
    expect(renderToStaticMarkup(toReact(tree))).toBe(
      '<g style="mix-blend-mode:multiply;--x:1"></g>',
    );
  });
});
