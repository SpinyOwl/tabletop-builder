import { describe, expect, it } from "vitest";
import { cleanIconCode, iconCodeFor } from "./iconCodes";

describe("icon codes", () => {
  it("derives a code from the file name", () => {
    expect(iconCodeFor("Fire Bolt.svg", [])).toBe("fire_bolt");
    expect(iconCodeFor("???.png", [])).toBe("icon");
  });

  it("numbers codes already taken", () => {
    const taken = [
      { code: "coin", asset: "a" },
      { code: "coin2", asset: "b" },
    ];
    expect(iconCodeFor("coin.png", taken)).toBe("coin3");
  });

  it("drops characters codes can't hold", () => {
    expect(cleanIconCode("fire bolt!")).toBe("firebolt");
  });
});
