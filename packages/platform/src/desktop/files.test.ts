import { describe, expect, it } from "vitest";
import { fakeDesktopApi } from "./test/fakeApi";
import { acceptFilters, createDesktopFiles } from "./files";

describe("desktop files", () => {
  it("turns an accept list into dialog filters", () => {
    expect(acceptFilters([".csv", "text/csv", ".xlsx"])).toEqual([
      { name: "csv, xlsx", extensions: ["csv", "xlsx"] },
    ]);
    expect(acceptFilters(["image/*"])).toEqual([]);
  });

  it("reads the picked files with their names and types", async () => {
    const { api, answerDialog } = fakeDesktopApi(
      new Map([["D:\\art\\hero.png", new Uint8Array([7])]]),
    );
    answerDialog(["D:\\art\\hero.png"]);
    expect(await createDesktopFiles(api).pick({ accept: [".png"], multiple: true })).toEqual([
      { name: "hero.png", type: "image/png", data: new Uint8Array([7]) },
    ]);
    expect(await createDesktopFiles(api).pick({ accept: [".png"] })).toEqual([]);
  });

  it("writes to the path picked in the save dialog", async () => {
    const { api, files, answerDialog } = fakeDesktopApi();
    answerDialog("/home/a/Duel.ttb");
    await createDesktopFiles(api).saveAs("Duel.ttb", new Uint8Array([1]), "application/zip");
    expect(files.get("/home/a/Duel.ttb")).toEqual(new Uint8Array([1]));
    await createDesktopFiles(api).saveAs("Duel.ttb", new Uint8Array([2]), "application/zip");
    expect(files.get("/home/a/Duel.ttb")).toEqual(new Uint8Array([1]));
  });
});
