import { describe, expect, it } from "vitest";
import { strToU8, unzipSync, zipSync } from "fflate";
import { createProject } from "../model/factory";
import { sha256Hex } from "./hash";
import { corruptAssets, packProject, projectFileName, unpackProject } from "./ttb";

const generator = { name: "Tabletop Builder", version: "0.1.0" };

async function projectWithAsset() {
  const p = createProject("Spells", "deck");
  const bytes = new Uint8Array([1, 2, 3, 4]);
  const id = await sha256Hex(bytes);
  p.assets.push({ id, name: "art.png", mime: "image/png", size: 4, kind: "image" });
  return { project: p, id, assets: new Map([[id, bytes]]) };
}

describe(".ttb", () => {
  it("round-trips a project with assets", async () => {
    const { project, id, assets } = await projectWithAsset();
    const back = unpackProject(packProject(project, assets, generator));
    expect(back.project).toEqual(project);
    expect(back.assets.get(id)).toEqual(assets.get(id));
    expect(back.missing).toEqual([]);
  });

  it("is a zip of the project folder", async () => {
    const { project, assets } = await projectWithAsset();
    const paths = Object.keys(unzipSync(packProject(project, assets, generator)));
    expect(paths).toContain("project.json");
    expect(paths).toContain("assets.json");
    expect(paths).toContain("assets/art.png");
    expect(paths).toContain(`decks/${project.decks[0]!.name}.json`);
  });

  it("reads a zipped folder with a top directory", async () => {
    const { project, assets } = await projectWithAsset();
    const inner = unzipSync(packProject(project, assets, generator));
    const wrapped = Object.fromEntries(Object.entries(inner).map(([p, b]) => [`Spells/${p}`, b]));
    expect(unpackProject(zipSync(wrapped)).project).toEqual(project);
  });

  it("reads the legacy single-document format", async () => {
    const { project, id, assets } = await projectWithAsset();
    const legacy = zipSync({
      "project.json": strToU8(JSON.stringify(project)),
      [`assets/${id}`]: assets.get(id)!,
    });
    const back = unpackProject(legacy);
    expect(back.project).toEqual(project);
    expect(back.assets.get(id)).toEqual(assets.get(id));
  });

  it("reports missing assets", () => {
    const p = createProject("X");
    p.assets.push({ id: "abc", name: "a.png", mime: "image/png", size: 1, kind: "image" });
    expect(unpackProject(packProject(p, new Map(), generator)).missing).toEqual(["abc"]);
  });

  it("rejects a zip without project.json", () => {
    expect(() => unpackProject(zipSync({ "a.txt": strToU8("x") }))).toThrow(/project.json/);
  });

  it("finds assets whose bytes do not match their hash", async () => {
    const { id, assets } = await projectWithAsset();
    assets.set("deadbeef", new Uint8Array([9]));
    expect(await corruptAssets(assets)).toEqual(["deadbeef"]);
    expect(assets.has(id)).toBe(true);
  });

  it("hashes with SHA-256", async () => {
    expect(await sha256Hex(strToU8("abc"))).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("makes safe file names", () => {
    expect(projectFileName({ name: 'a/b:c*"' })).toBe("a_b_c_.ttb");
    expect(projectFileName({ name: "  " })).toBe("project.ttb");
  });
});
