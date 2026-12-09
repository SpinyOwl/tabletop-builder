import { createProject, packProject, sha256Hex } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { describe, expect, it } from "vitest";
import { GENERATOR, importProjectFile } from "./files";

describe("importProjectFile", () => {
  it("skips assets whose bytes do not match their hash", async () => {
    const platform = createMemoryPlatform();
    const good = new Uint8Array([1, 2, 3]);
    const goodId = await sha256Hex(good);
    const project = createProject("Spells");
    project.assets.push(
      { id: goodId, name: "good.png", mime: "image/png", size: 3, kind: "image" },
      { id: "0".repeat(64), name: "bad.png", mime: "image/png", size: 1, kind: "image" },
    );
    const assets = new Map([
      [goodId, good],
      ["0".repeat(64), new Uint8Array([9])],
    ]);
    const result = await importProjectFile(platform, packProject(project, assets, GENERATOR));
    expect(result.missing).toEqual(["0".repeat(64)]);
    expect(await platform.assets.has(goodId)).toBe(true);
    expect(await platform.assets.has("0".repeat(64))).toBe(false);
  });
});
