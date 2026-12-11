import { describe, expect, it } from "vitest";
import { createComponent, outlinePath } from "@ttb/core";
import { createContext } from "./context";
import { toSvgString } from "./el";
import { renderComponentSvg } from "./render";

const render = (shape: Parameters<typeof createComponent>[1]) =>
  toSvgString(
    renderComponentSvg(
      createComponent("token", { width: 25, height: 25, bleed: 2, ...shape }),
      "face",
      createContext({ target: "print" }),
    ),
  );

describe("component shape", () => {
  it("clips a rectangle to its bleed box", () => {
    expect(render({})).toContain(
      '<clipPath id="clip"><rect x="-2" y="-2" width="29" height="29"/>',
    );
  });

  it("clips a round token to its circle grown by the bleed", () => {
    const d = outlinePath({ width: 25, height: 25, radius: 0, shape: { kind: "ellipse" } }, 2);
    expect(render({ shape: { kind: "ellipse" } })).toContain(
      `<clipPath id="clip"><path d="${d}"/>`,
    );
  });

  it("clips a hex token to its hexagon grown by the bleed", () => {
    expect(render({ shape: { kind: "hex", orientation: "flat" } })).toMatch(
      /<clipPath id="clip"><path d="M-2\.309 12\.5L/,
    );
  });
});

describe("trimmed corners", () => {
  const rounded = createComponent("card", { radius: 3 });
  const svg = (bleed: boolean) =>
    toSvgString(renderComponentSvg(rounded, "face", createContext(), { bleed }));

  it("rounds a trimmed card to its radius and keeps the bleed box square", () => {
    expect(svg(false)).toMatch(/<clipPath[^>]*><rect[^>]*rx="3"/);
    expect(svg(true)).not.toContain('rx="3"');
  });
});
