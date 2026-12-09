import { describe, expect, it } from "vitest";
import { strToU8 } from "fflate";
import { createProject } from "../model/factory";
import { sha256Hex } from "./hash";
import { packProject, projectFileName, unpackProject } from "./ttb";

describe(".ttb", () => {
  it("round-trips a project with assets", async () => {
    const p = createProject("Spells", "deck");
    const bytes = new Uint8Array([1, 2, 3, 4]);
    const id = await sha256Hex(bytes);
    p.assets.push({ id, name: "art.png", mime: "image/png", size: 4, kind: "image" });
    const file = packProject(p, new Map([[id, bytes]]));
    const back = unpackProject(file);
    expect(back.project).toEqual(p);
    expect(back.assets.get(id)).toEqual(bytes);
    expect(back.missing).toEqual([]);
  });

  it("reports missing assets", () => {
    const p = createProject("X");
    p.assets.push({ id: "abc", name: "a.png", mime: "image/png", size: 1, kind: "image" });
    expect(unpackProject(packProject(p)).missing).toEqual(["abc"]);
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
