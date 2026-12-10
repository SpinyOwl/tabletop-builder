import { afterEach, describe, expect, it } from "vitest";
import { createProject, writeProjectFolder, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { GENERATOR } from "./files";
import { localFolderLinks } from "./folderLinks";
import { withFolderSync } from "./folderSync";
import { localRecentFolders } from "./recentFolders";
import { openProjectFolder, refreshFromFolder, saveProjectToFolder } from "./projectFolders";

afterEach(() => localStorage.clear());

const strToU8 = (text: string) => new TextEncoder().encode(text);
const strFromU8 = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

function setUp(projectsInFolders = false) {
  const memory = createMemoryPlatform();
  const base = { ...memory, capabilities: { ...memory.capabilities, projectsInFolders } };
  const links = localFolderLinks();
  const sync = withFolderSync(base, links);
  const folders = { links, recent: localRecentFolders(), remember: sync.remember, read: sync.read };
  return { base, platform: sync.platform, folders };
}

const manifestName = (files: Map<string, Uint8Array>) =>
  (JSON.parse(strFromU8(files.get("project.json")!)) as Project).name;

describe("project folders", () => {
  it("saves a project to a folder and keeps writing changes there", async () => {
    const { base, platform, folders } = setUp();
    const project = createProject("Spells", "deck");
    const folder = await saveProjectToFolder(platform, folders, project, async () => true);
    expect(folders.links.get(project.id)).toEqual(folder);
    expect(manifestName(await base.folders!.read(folder!))).toBe("Spells");

    const deck = project.decks[0]!;
    await platform.projects.save({ ...project, decks: [{ ...deck, name: "Renamed" }] });
    const files = await base.folders!.read(folder!);
    expect(files.has("decks/Renamed.json")).toBe(true);
    expect(files.has(`decks/${deck.name}.json`)).toBe(false);
  });

  it("leaves the user's own files in the folder alone", async () => {
    const { base, platform, folders } = setUp();
    const folder = (await base.folders!.pick())!;
    await base.folders!.write(folder, {
      write: new Map([["README.md", strToU8("hi")]]),
      remove: [],
    });
    const project = createProject("Spells");
    folders.links.set(project.id, folder);
    await platform.projects.save(project);
    expect((await base.folders!.read(folder)).has("README.md")).toBe(true);
  });

  it("opens a folder into the library and links it", async () => {
    const { base, platform, folders } = setUp();
    const project = createProject("From disk", "deck");
    const folder = (await base.folders!.pick())!;
    const files = writeProjectFolder(project, new Map(), GENERATOR);
    await base.folders!.write(folder, { write: files, remove: [] });
    // The picker of the memory platform makes a new folder; hand out this one.
    base.folders!.pick = async () => folder;
    const loaded = await openProjectFolder(platform, folders);
    expect(loaded?.project.name).toBe("From disk");
    expect(await base.projects.load(project.id)).toEqual(project);
    expect(folders.links.get(project.id)).toEqual(folder);
  });

  it("reloads a linked project with changes made on disk", async () => {
    const { base, platform, folders } = setUp();
    const project = createProject("Spells");
    const folder = (await saveProjectToFolder(platform, folders, project, async () => true))!;
    const manifest = {
      ...JSON.parse(strFromU8((await base.folders!.read(folder)).get("project.json")!)),
      name: "Pulled",
    };
    await base.folders!.write(folder, {
      write: new Map([["project.json", strToU8(JSON.stringify(manifest))]]),
      remove: [],
    });
    expect(await refreshFromFolder(platform, folders, project.id)).toBe(true);
    expect((await base.projects.load(project.id))?.name).toBe("Pulled");
  });

  it("asks before replacing a project already in the folder", async () => {
    const { base, platform, folders } = setUp();
    const folder = (await base.folders!.pick())!;
    const other = writeProjectFolder(createProject("Other"), new Map(), GENERATOR);
    await base.folders!.write(folder, { write: other, remove: [] });
    base.folders!.pick = async () => folder;
    const project = createProject("Spells");
    expect(
      await saveProjectToFolder(platform, folders, project, async () => false),
    ).toBeUndefined();
    expect(folders.links.get(project.id)).toBeUndefined();
  });

  it("lists a linked folder among the recent ones", async () => {
    const { platform, folders } = setUp();
    const project = createProject("Spells");
    const folder = await saveProjectToFolder(platform, folders, project, async () => true);
    expect(folders.recent.list()).toMatchObject([
      { folder, projectId: project.id, name: "Spells" },
    ]);
  });

  describe("where projects live in folders", () => {
    it("keeps a linked project in its folder alone", async () => {
      const { base, platform, folders } = setUp(true);
      const project = createProject("Spells", "deck");
      await base.projects.save(project);
      const folder = (await saveProjectToFolder(platform, folders, project, async () => true))!;
      expect(await base.projects.load(project.id)).toBeUndefined();
      expect(manifestName(await base.folders!.read(folder))).toBe("Spells");
      await platform.projects.save({ ...project, name: "Renamed" });
      expect(await base.projects.load(project.id)).toBeUndefined();
      expect((await platform.projects.load(project.id))?.name).toBe("Renamed");
    });

    it("loads a linked project from its folder after a restart", async () => {
      const { base, platform, folders } = setUp(true);
      const project = createProject("Spells");
      const folder = (await saveProjectToFolder(platform, folders, project, async () => true))!;
      const restarted = withFolderSync(base, folders.links);
      expect((await restarted.platform.projects.load(project.id))?.name).toBe("Spells");
      expect(folders.links.get(project.id)).toEqual(folder);
    });
  });
});
