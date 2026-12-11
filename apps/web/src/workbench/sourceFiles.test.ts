import { describe, expect, it } from "vitest";
import { createProject, writeProjectFolder } from "@ttb/core";
import { GENERATOR } from "../state/files";
import {
  counterpartPath,
  editorPathOfFile,
  sourceFileAt,
  sourceLanguage,
  sourcePathOf,
} from "./sourceFiles";
import { isSourcePath, tabTitle } from "./tabs";

describe("source files", () => {
  it("keys a resource's file by its id and other files by their path", () => {
    const template = { path: "templates/Card.json", ref: { kind: "template", id: "c1" } } as const;
    expect(sourcePathOf(template)).toBe("src/c/c1.json");
    expect(sourcePathOf({ path: "tables/Cards.csv", ref: { kind: "table", id: "t1" } })).toBe(
      "src/t/t1.csv",
    );
    expect(sourcePathOf({ path: "project.json" })).toBe("src/file/project.json");
    expect(sourcePathOf({ path: "icons.json", category: "icons" })).toBe("src/file/icons.json");
    expect(sourcePathOf({ path: "assets/a.png", ref: { kind: "asset", id: "a" } })).toBe(undefined);
    expect(isSourcePath("src/c/c1.json")).toBe(true);
    expect(isSourcePath("c/c1")).toBe(false);
  });

  it("opens a file's editor: resource, category tab or overview", () => {
    expect(editorPathOfFile({ path: "decks/D.json", ref: { kind: "deck", id: "d" } })).toBe("d/d");
    expect(editorPathOfFile({ path: "variables.json", category: "variables" })).toBe(
      "resources/variables",
    );
    expect(editorPathOfFile({ path: "project.json" })).toBe("");
    expect(editorPathOfFile({ path: "fonts.json", category: "assets" })).toBe(undefined);
  });

  it("shows a file's text exactly as the project folder saves it", () => {
    const project = createProject("Spells", "deck");
    const saved = writeProjectFolder(project, new Map(), GENERATOR);
    const table = project.tables[0]!;
    const csv = sourceFileAt(project, `src/t/${table.id}.csv`);
    const csvPath = [...saved.keys()].find((p) => p.startsWith("tables/") && p.endsWith(".csv"))!;
    expect(csv?.entry.path).toBe(csvPath);
    expect(csv?.text).toBe(new TextDecoder().decode(saved.get(csvPath)));
    expect(csv?.siblings.map((s) => s.path)).toEqual([csvPath.replace(/csv$/, "json"), csvPath]);
    const title = (path: string) => tabTitle(project, path, (key) => key);
    expect(title("src/file/project.json")).toBe("project.json");
    expect(title(`src/t/${table.id}.csv`)).toBe(csvPath.slice("tables/".length));
    expect(title("src/c/gone.json")).toBe(undefined);
    expect(sourceFileAt(project, "src/file/project.json")?.text).toContain('"schemaVersion"');
    expect(sourceFileAt(project, "src/c/gone.json")).toBe(undefined);
  });

  it("switches between an editor and its file", () => {
    const project = createProject("Spells", "deck");
    const template = project.templates[0]!;
    expect(counterpartPath(project, `c/${template.id}`)).toBe(`src/c/${template.id}.json`);
    expect(counterpartPath(project, `src/c/${template.id}.json`)).toBe(`c/${template.id}`);
    expect(counterpartPath(project, "")).toBe("src/file/project.json");
    expect(counterpartPath(project, "src/file/project.json")).toBe("");
    expect(counterpartPath(project, "translations")).toBe(undefined);
  });

  it("highlights JSON, HTML and CSS, the rest as plain text", () => {
    expect(sourceLanguage("templates/A.json")).toBe("json");
    expect(sourceLanguage("markup/Card.html")).toBe("html");
    expect(sourceLanguage("tables/Cards.csv")).toBe("plaintext");
  });
});
