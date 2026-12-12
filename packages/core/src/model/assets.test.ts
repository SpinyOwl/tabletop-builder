import { describe, expect, it } from "vitest";
import { createProject } from "./factory";
import { addAsset, addUploadedFont } from "./assets";
import type { Asset } from "./project";

const file = (id: string, kind: Asset["kind"] = "font"): Asset => ({
  id,
  name: `${id}.ttf`,
  mime: "font/ttf",
  size: 10,
  kind,
});

describe("project assets", () => {
  it("adds a file once", () => {
    const project = createProject("P");
    addAsset(project, file("a", "image"));
    addAsset(project, file("a", "image"));
    expect(project.assets.map((a) => a.id)).toEqual(["a"]);
  });

  it("lists an uploaded face, and a new file of the same face replaces the old one", () => {
    const project = createProject("P");
    const face = { family: "Lora", weight: 700, style: "normal" as const };
    addUploadedFont(project, file("v1"), face);
    addUploadedFont(project, file("v2"), face);
    addUploadedFont(project, file("v3"), { ...face, style: "italic" });
    expect(project.fonts).toEqual([
      { ...face, asset: "v2", source: "upload" },
      { ...face, style: "italic", asset: "v3", source: "upload" },
    ]);
    expect(project.assets.map((a) => a.id)).toEqual(["v1", "v2", "v3"]);
  });
});
