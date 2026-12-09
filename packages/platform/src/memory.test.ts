import { describe, expect, it } from "vitest";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "./memory";

describe("memory platform", () => {
  it("keeps projects", async () => {
    const p = createMemoryPlatform();
    const project = createProject("Test", "deck");
    await p.projects.save(project);
    expect(await p.projects.load(project.id)).toEqual(project);
  });
});
