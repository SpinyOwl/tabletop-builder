import { describe, expect, it } from "vitest";
import { createProject } from "@ttb/core";
import { exportStem } from "./useExportRun";

describe("exportStem", () => {
  const project = createProject("My game", "deck");

  it("names the file after the deck", () => {
    const deck = project.decks[0]!;
    expect(exportStem(project, { kind: "deck", id: deck.id })).toBe(deck.name);
  });

  it("uses the project name for the whole project or a missing target", () => {
    expect(exportStem(project, { kind: "project" })).toBe("My game");
    expect(exportStem(project, { kind: "component", id: "gone" })).toBe("My game");
  });
});
