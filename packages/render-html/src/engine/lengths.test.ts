import { describe, expect, it } from "vitest";
import { rootFontCss, scaleLengths, scaleStyleAttributes } from "./lengths";

describe("scaled lengths", () => {
  it("multiplies absolute units and leaves relative ones", () => {
    expect(scaleLengths("a{width:20mm;margin:-1.5px .5pt;font-size:1.2em;top:50%}", 4)).toBe(
      "a{width:80mm;margin:-6px 2pt;font-size:1.2em;top:50%}",
    );
    expect(scaleLengths("b{border:1PX solid;z-index:3}", 4)).toBe("b{border:4PX solid;z-index:3}");
  });

  it("scales only style attributes in HTML", () => {
    expect(scaleStyleAttributes('<p style="width:2mm" title="2mm">2mm</p>', 4)).toBe(
      '<p style="width:8mm" title="2mm">2mm</p>',
    );
  });

  it("stays linear on long digit runs", () => {
    const digits = "9".repeat(100_000);
    const started = performance.now();
    expect(scaleLengths(`${digits}x`, 4)).toBe(`${digits}x`);
    expect(performance.now() - started).toBeLessThan(500);
  });

  it("scales the root font", () => {
    expect(rootFontCss(4)).toBe(".ttb-root{font-size:64px}");
  });
});
