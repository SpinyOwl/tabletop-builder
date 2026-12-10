import { describe, expect, it } from "vitest";
import { createComponent, createGroup, createNode, nodeSize, parseRichText } from "@ttb/core";
import { createContext } from "./context";
import { toSvgString } from "./el";
import { renderComponentSvg } from "./render";
import { repeatOffset } from "./render-repeat";

function ring(extra: Record<string, unknown> = {}, text = "{{$item}}") {
  const label = createNode({
    type: "text",
    box: { w: 6, h: 6, fit: "none" },
    content: parseRichText(text),
  });
  return createNode({
    type: "repeat",
    layout: "ring",
    radius: 15,
    count: 4,
    child: label,
    ...extra,
  });
}

const svg = (node: ReturnType<typeof ring>, ctx = createContext()) =>
  toSvgString(
    renderComponentSvg(
      createComponent("card", { width: 63, height: 88, face: createGroup([node]) }),
      "face",
      ctx,
    ),
  );

describe("ring repeater", () => {
  it("places copies around a full circle, each turned outwards, starting at the top", () => {
    const node = ring();
    expect(repeatOffset(node, 0, 4)).toEqual({ x: 15, y: 0, turn: 0 });
    const right = repeatOffset(node, 1, 4);
    expect(right.x).toBeCloseTo(30);
    expect(right.y).toBeCloseTo(15);
    expect(right.turn).toBe(90);
    expect(nodeSize(node)).toEqual({ w: 36, h: 36 });
  });

  it("takes the count and {{$item}} from the items list", () => {
    const out = svg(ring({ items: "10, 9, 8" }));
    expect(out).toContain(">10<");
    expect(out).toContain(">8<");
    expect(out.match(/<text/g)).toHaveLength(3);
    expect(out).toContain("rotate(120 3 3)");
  });

  it("numbers copies from 0 with {{$i}}", () => {
    const out = svg(ring({}, "{{$i}}"));
    expect(out).toContain(">0<");
    expect(out).toContain(">3<");
  });

  it("reads a bound items list from the card", () => {
    const node = ring({ bind: { items: { kind: "template", template: "{{Steps}}" } } });
    const ctx = createContext({ resolveField: (n) => (n === "Steps" ? "a,b" : undefined) });
    const out = svg(node, ctx);
    expect(out).toContain(">a<");
    expect(out).toContain(">b<");
    expect(out.match(/<text/g)).toHaveLength(2);
  });
});
