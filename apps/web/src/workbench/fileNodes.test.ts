import { describe, expect, it } from "vitest";
import { File, FileBraces, FileSpreadsheet } from "lucide-react";
import { fileIcon, fileNodes } from "./fileNodes";

describe("file nodes", () => {
  it("puts folders first, project.json first among files, names in order", () => {
    const nodes = fileNodes([
      { path: "variables.json", category: "variables" },
      { path: "project.json" },
      { path: "templates/B.json", ref: { kind: "template", id: "b" } },
      { path: "decks/D.json", ref: { kind: "deck", id: "d" } },
      { path: "templates/A.json", ref: { kind: "template", id: "a" } },
    ]);
    expect(nodes.map((n) => n.label)).toEqual([
      "decks",
      "templates",
      "project.json",
      "variables.json",
    ]);
    expect(nodes[1]!.children.map((n) => n.label)).toEqual(["A.json", "B.json"]);
    expect(nodes[1]!.children[0]!.entry?.ref).toEqual({ kind: "template", id: "a" });
  });

  it("picks an icon by extension", () => {
    expect(fileIcon("a.json")).toBe(FileBraces);
    expect(fileIcon("Cards.CSV")).toBe(FileSpreadsheet);
    expect(fileIcon("font.woff2")).toBe(File);
  });
});
