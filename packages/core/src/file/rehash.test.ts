import { describe, expect, it } from "vitest";
import { createProject } from "../model/factory";
import { sha256Hex } from "./hash";
import { rehashAssets } from "./rehash";

describe("rehashAssets", () => {
  it("gives edited assets and their references the new hash", async () => {
    const project = createProject("X");
    const oldId = "a".repeat(64);
    project.assets.push({ id: oldId, name: "art.png", mime: "image/png", size: 1, kind: "image" });
    project.icons.push({ code: "fire", asset: oldId });
    const edited = new Uint8Array([5, 6]);
    const back = await rehashAssets({ project, assets: new Map([[oldId, edited]]), missing: [] });
    const hash = await sha256Hex(edited);
    expect(back.project.assets[0]).toMatchObject({ id: hash, size: 2 });
    expect(back.project.icons[0]!.asset).toBe(hash);
    expect(back.assets.get(hash)).toEqual(edited);
  });
});
