import { afterEach, describe, expect, it } from "vitest";
import { createProject, type Project } from "@ttb/core";
import { createMemoryPlatform } from "@ttb/platform";
import { localFolderLinks } from "./folderLinks";
import { withFolderSync } from "./folderSync";
import { changedPaths, reloadFromFolder } from "./folderReload";
import { saveProjectToFolder } from "./projectFolders";
import { createProjectStore } from "./projectStore";
import { localRecentFolders } from "./recentFolders";

afterEach(() => localStorage.clear());

const text = (s: string) => new TextEncoder().encode(s);

async function setUp() {
  const base = createMemoryPlatform();
  const links = localFolderLinks();
  const { platform, ...access } = withFolderSync(base, links);
  const folders = { ...access, links, recent: localRecentFolders() };
  const store = createProjectStore(platform);
  const project = createProject("Spells", "deck");
  const folder = (await saveProjectToFolder(platform, folders, project, async () => true))!;
  store.getState().open(project);
  const ctx = { platform, folders, store, folder };
  /** Edits a file of the folder the way an outside program would. */
  const editOnDisk = async (path: string, edit: (text: string) => string) => {
    const old = new TextDecoder().decode((await base.folders!.read(folder)).get(path));
    await base.folders!.write(folder, { write: new Map([[path, text(edit(old))]]), remove: [] });
  };
  const tablePath = (p: Project) => `tables/${p.tables[0]!.name}.csv`;
  return { base, ctx, store, project, editOnDisk, tablePath, folder };
}

describe("reload from folder", () => {
  it("ignores files the app wrote itself and files not of the project", async () => {
    const { base, ctx, folder } = await setUp();
    await base.folders!.write(folder, { write: new Map([["notes.md", text("x")]]), remove: [] });
    expect(await reloadFromFolder(ctx)).toEqual({ kind: "unchanged" });
  });

  it("takes an outside edit into the open project", async () => {
    const { ctx, store, project, editOnDisk, tablePath } = await setUp();
    await editOnDisk(tablePath(project), (csv) => `${csv}\r\n,Fireball`);
    const result = await reloadFromFolder(ctx);
    expect(result).toMatchObject({ kind: "reloaded", paths: [tablePath(project)] });
    const rows = store.getState().project!.tables[0]!.rows;
    expect(rows.some((r) => Object.values(r.cells).includes("Fireball"))).toBe(true);
    expect(store.getState().status).toBe("idle");
  });

  it("keeps unwritten edits to other files", async () => {
    const { ctx, store, project, editOnDisk, tablePath } = await setUp();
    store.getState().update((d) => {
      d.decks[0]!.name = "Spells deck";
    });
    await editOnDisk(tablePath(project), (csv) => `${csv}\r\n,Fireball`);
    expect((await reloadFromFolder(ctx)).kind).toBe("reloaded");
    expect(store.getState().project!.decks[0]!.name).toBe("Spells deck");
    expect(store.getState().status).toBe("pending");
  });

  it("writes nothing to the folder until a conflict is resolved", async () => {
    const { base, ctx, store, editOnDisk, folder } = await setUp();
    store.getState().update((d) => {
      d.name = "Mine";
    });
    await editOnDisk("project.json", (json) => json.replace('"Spells"', '"Theirs"'));
    const result = await reloadFromFolder(ctx);
    await ctx.platform.projects.save(store.getState().project!);
    const onDisk = () =>
      base.folders!.read(folder).then((f) => new TextDecoder().decode(f.get("project.json")));
    expect(await onDisk()).toContain('"Theirs"');
    if (result.kind === "conflict") await result.resolve("disk");
    await store.getState().close();
    expect(await onDisk()).toContain('"Theirs"');
  });

  it("reports a conflict and resolves it with the disk or the editor version", async () => {
    const { ctx, store, project, editOnDisk } = await setUp();
    store.getState().update((d) => {
      d.name = "Mine";
    });
    await editOnDisk("project.json", (json) => json.replace('"Spells"', '"Theirs"'));
    const result = await reloadFromFolder(ctx);
    expect(result).toMatchObject({ kind: "conflict", paths: ["project.json"] });
    if (result.kind !== "conflict") return;
    await result.resolve("mine");
    expect(store.getState().project!.name).toBe("Mine");
    await result.resolve("disk");
    expect(store.getState().project!.name).toBe("Theirs");
    expect(project.name).toBe("Spells");
  });

  it("lists changed paths of the project only", () => {
    const before = new Map([["project.json", text("{}")]]);
    const after = new Map([
      ["project.json", text('{"a":1}')],
      ["README.md", text("hi")],
    ]);
    expect(changedPaths(before, after)).toEqual(["project.json"]);
  });
});
