import { afterEach, describe, expect, it } from "vitest";
import { createProject } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { localFolderLinks } from "./folderLinks";
import { withFolderSync } from "./folderSync";

afterEach(() => localStorage.clear());

async function linked() {
  const base = createMemoryPlatform();
  const links = localFolderLinks();
  const sync = withFolderSync(base, links);
  const project = createProject("Spells", "deck");
  const folder = (await base.folders!.pick())!;
  links.set(project.id, folder);
  return { base, sync, project, folder };
}

describe("folder sync", () => {
  it("knows the files it wrote and writes them as filesOf says", async () => {
    const { sync, project, folder } = await linked();
    expect(sync.known(folder)).toBeUndefined();
    await sync.platform.projects.save(project);
    await sync.idle();
    expect(sync.known(folder)).toEqual(await sync.filesOf(project));
  });

  it("holds writes to a folder until released", async () => {
    const { base, sync, project, folder } = await linked();
    const release = sync.hold(folder);
    await sync.platform.projects.save(project);
    expect((await base.folders!.read(folder)).size).toBe(0);
    release();
    await sync.platform.projects.save(project);
    expect((await base.folders!.read(folder)).has("project.json")).toBe(true);
  });

  it("parses files without touching the folder", async () => {
    const { sync, project } = await linked();
    const { project: parsed } = await sync.parse(await sync.filesOf(project));
    expect(parsed.name).toBe("Spells");
  });
});
