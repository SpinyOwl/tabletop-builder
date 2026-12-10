import { describe, expect, it } from "vitest";
import { cutDxf } from "./dxf";
import { translate } from "./matrix";

const paper = { width: 210, height: 297 };

describe("cutDxf", () => {
  const dxf = cutDxf(
    [
      { kind: "cut", d: "M0 0H10V5H0Z", matrix: translate(10, 20) },
      { kind: "score", d: "M0 0H10", matrix: translate(0, 0) },
    ],
    paper,
  );

  it("is an R12 file with CUT and SCORE layers", () => {
    expect(dxf).toMatch(/^0\nSECTION\n2\nHEADER\n9\n\$ACADVER\n1\nAC1009\n/);
    expect(dxf).toContain("0\nLAYER\n2\nCUT\n70\n0\n62\n1\n");
    expect(dxf).toContain("0\nLAYER\n2\nSCORE\n70\n0\n62\n5\n");
    expect(dxf.trimEnd().endsWith("0\nEOF")).toBe(true);
  });

  it("writes closed outlines once per corner, with y measured from the bottom", () => {
    const cut = dxf.split("0\nPOLYLINE\n")[1]!;
    expect(cut).toMatch(/^8\nCUT\n66\n1\n70\n1\n/);
    const vertices = [...cut.matchAll(/0\nVERTEX\n8\nCUT\n10\n([\d.]+)\n20\n([\d.]+)/g)].map(
      (m) => [Number(m[1]), Number(m[2])],
    );
    expect(vertices).toEqual([
      [10, 277],
      [20, 277],
      [20, 272],
      [10, 272],
    ]);
    const score = dxf.split("0\nPOLYLINE\n")[2]!;
    expect(score).toMatch(/^8\nSCORE\n66\n1\n70\n0\n/);
  });
});
