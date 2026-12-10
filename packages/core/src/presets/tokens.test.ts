import { describe, expect, it } from "vitest";
import { findComponentPreset } from "./components";
import { TOKEN_PRESETS } from "./tokens";

const built = (id: string) => findComponentPreset(id)!.build();

describe("token presets", () => {
  it("offers round, hex and square tokens", () => {
    expect(TOKEN_PRESETS.map((p) => p.id)).toEqual([
      "token",
      "token-round-16",
      "token-round-32",
      "token-round-38",
      "token-hex-30",
      "token-counter-½″",
      "token-counter-16",
      "token-double",
    ]);
  });

  it("cuts round tokens along a circle of the given diameter", () => {
    const c = built("token-round-32");
    expect([c.kind, c.width, c.height, c.shape]).toEqual(["token", 32, 32, { kind: "ellipse" }]);
  });

  it("makes the hex token 30 mm tall across its points", () => {
    const c = built("token-hex-30");
    expect(c.shape).toEqual({ kind: "hex", orientation: "pointy" });
    expect(c.height).toBe(30);
    expect(c.width).toBeCloseTo(26, 0);
  });

  it("makes the ½″ counter a 12.7 mm square", () => {
    const c = built("token-counter-½″");
    expect([c.width, c.height, c.shape.kind]).toEqual([12.7, 12.7, "rect"]);
  });

  it("binds the token's name to the {{Name}} field", () => {
    const names = built("token").face.children.map((n) => n.name);
    expect(names).toEqual(["Background", "Ring", "Name"]);
  });

  it("gives the double-sided token a wounded back", () => {
    const c = built("token-double");
    expect(c.back?.name).toBe("Back");
    expect(c.back?.children.map((n) => n.name)).toContain("Wounded");
    expect(built("token").back).toBeUndefined();
  });
});
