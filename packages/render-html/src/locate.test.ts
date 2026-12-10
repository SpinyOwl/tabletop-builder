import { describe, expect, it } from "vitest";
import type { LayoutBox, LayoutRun } from "./engine/types";
import { locateOverflow, locateSource } from "./locate";
import { SOURCE_POS_ATTR } from "./prepare";

const run = (text: string, x: number, y: number, width = 10): LayoutRun => ({
  text,
  x,
  y,
  width,
  height: 4,
});
const box = (
  [x, y, width, height]: number[],
  runs: LayoutRun[] = [],
  children: LayoutBox[] = [],
): LayoutBox => ({ x: x!, y: y!, width: width!, height: height!, runs, children });

/** <div@0><h1@5>Fire ball</h1><div@30 class=art></div><p@60>Deal 4 <b@70>big</b> damage</p></div> */
const at = (pos: number) => `${SOURCE_POS_ATTR}="${pos}"`;
const html =
  `<div class="ttb-root"><div ${at(0)}><h1 ${at(5)}>Fire   ball</h1>` +
  `<div ${at(30)}></div><p ${at(60)}>Deal 4 <b ${at(70)}>big</b> damage</p></div></div>`;
const layout = box(
  [0, 0, 60, 80],
  [],
  [
    box(
      [0, 0, 60, 80],
      [],
      [
        box([2, 2, 56, 6], [run("Fire ball", 0, 0, 30)]),
        box([2, 10, 56, 30]),
        box(
          [2, 42, 56, 20],
          [run("Deal 4 ", 0, 0, 20), run("BIG", 20, 0, 8), run(" damage", 0, 5, 20)],
        ),
      ],
    ),
  ],
);

describe("locateSource", () => {
  it("finds the tag around the text under the point", () => {
    expect(locateSource(html, layout, { x: 5, y: 4 })).toBe(5);
    expect(locateSource(html, layout, { x: 24, y: 44 })).toBe(70);
    expect(locateSource(html, layout, { x: 10, y: 49 })).toBe(60);
  });

  it("finds the tag holding a box's text when the point is beside it", () => {
    expect(locateSource(html, layout, { x: 50, y: 50 })).toBe(60);
    expect(locateSource(html, layout, { x: 50, y: 4 })).toBe(5);
  });

  it("falls back to the box around an empty one, and to nothing outside", () => {
    expect(locateSource(html, layout, { x: 20, y: 20 })).toBe(0);
    expect(locateSource(html, layout, { x: 70, y: 90 })).toBeUndefined();
  });

  it("leaves runs that match no text unpaired and keeps pairing the rest", () => {
    const marked = box(
      [0, 0, 60, 80],
      [],
      [
        box(
          [0, 0, 60, 80],
          [],
          [
            box([2, 2, 56, 6], [run("•", 0, 0, 2), run("Fire ball", 3, 0, 30)]),
            box([2, 42, 56, 20], [run("Deal 4 ", 0, 0, 20)]),
          ],
        ),
      ],
    );
    expect(locateSource(html, marked, { x: 3, y: 4 })).toBe(5);
    expect(locateSource(html, marked, { x: 10, y: 44 })).toBe(60);
  });
});

describe("locateOverflow", () => {
  it("names the tag whose text first runs past its box", () => {
    expect(locateOverflow(html, layout)).toBeUndefined();
    const spill = box(
      [0, 0, 60, 80],
      [],
      [
        box(
          [0, 0, 60, 80],
          [],
          [
            box([2, 2, 56, 6], [run("Fire ball", 0, 0, 30)]),
            box(
              [2, 42, 56, 4],
              [run("Deal 4 ", 0, 0, 20), run("BIG", 20, 0, 8), run(" damage", 0, 5)],
            ),
          ],
        ),
      ],
    );
    expect(locateOverflow(html, spill)).toBe(60);
  });
});
