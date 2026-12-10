import { describe, expect, it } from "vitest";
import { strToU8, unzipSync } from "fflate";
import { bundleFiles } from "./bundle";

describe("bundleFiles", () => {
  it("returns a single file as it is", () => {
    const bytes = strToU8("x");
    expect(bundleFiles([{ path: "en/a.png", bytes }], "deck")).toEqual({
      name: "a.png",
      bytes,
      mime: "image/png",
    });
  });

  it("zips several files with their folders", () => {
    const zip = bundleFiles(
      [
        { path: "en/a.png", bytes: strToU8("a") },
        { path: "ru/a.png", bytes: strToU8("b") },
      ],
      "deck",
    )!;
    expect(zip.name).toBe("deck.zip");
    expect(Object.keys(unzipSync(zip.bytes))).toEqual(["en/a.png", "ru/a.png"]);
  });

  it("has nothing to download without files", () => {
    expect(bundleFiles([], "deck")).toBeUndefined();
  });
});
