import { describe, expect, it } from "vitest";
import { fakeDesktopApi } from "./test/fakeApi";
import { createDesktopFolders, folderRef, relativePath } from "./folders";

const bytes = (n: number) => new Uint8Array([n]);

describe("desktop folders", () => {
  it("picks a folder by its absolute path", async () => {
    const { api, answerDialog } = fakeDesktopApi();
    answerDialog("C:\\Games\\duel");
    expect(await createDesktopFolders(api).pick()).toEqual({ id: "C:\\Games\\duel", name: "duel" });
    expect(await createDesktopFolders(api).pick()).toBeUndefined();
  });

  it("reads every file below the folder except hidden ones", async () => {
    const files = new Map([
      ["/g/duel/project.json", bytes(1)],
      ["/g/duel/tables/Spells.csv", bytes(2)],
      ["/g/duel/.git/HEAD", bytes(3)],
    ]);
    const folders = createDesktopFolders(fakeDesktopApi(files).api);
    expect(await folders.read(folderRef("/g/duel"))).toEqual(
      new Map([
        ["project.json", bytes(1)],
        ["tables/Spells.csv", bytes(2)],
      ]),
    );
  });

  it("removes, then writes, and tolerates files already gone", async () => {
    const { api, files } = fakeDesktopApi(new Map([["/g/duel/a.json", bytes(1)]]));
    await createDesktopFolders(api).write(folderRef("/g/duel"), {
      write: new Map([["decks/b.json", bytes(2)]]),
      remove: ["a.json", "gone.json"],
    });
    expect(files).toEqual(new Map([["/g/duel/decks/b.json", bytes(2)]]));
  });

  it("has access only to folders that exist", async () => {
    const folders = createDesktopFolders(fakeDesktopApi(new Map([["/g/a/x", bytes(1)]])).api);
    expect(await folders.ensureAccess(folderRef("/g/a"))).toBe(true);
    expect(await folders.ensureAccess(folderRef("/g/missing"))).toBe(false);
  });

  it("reports changed files below the folder, without hidden ones", () => {
    const { api, touch } = fakeDesktopApi();
    const seen: string[][] = [];
    const stop = createDesktopFolders(api).watch!(folderRef("C:\\g\\duel"), (p) => seen.push(p));
    touch("C:\\g\\duel", "C:\\g\\duel\\tables\\Spells.csv", "C:\\g\\duel\\.git\\index");
    touch("C:\\g\\duel", "C:\\g\\duel\\.git\\HEAD");
    expect(seen).toEqual([["tables/Spells.csv"]]);
    stop();
  });

  it("makes paths relative to the folder", () => {
    expect(relativePath("/g/duel/", "/g/duel/assets/hero.png")).toBe("assets/hero.png");
  });
});
