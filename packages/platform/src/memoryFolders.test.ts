import { describe, expect, it } from "vitest";
import { createMemoryFolders } from "./memoryFolders";

const bytes = (n: number) => new Uint8Array([n]);

describe("memory folders", () => {
  it("writes, removes and reads files of a picked folder", async () => {
    const folders = createMemoryFolders();
    const folder = (await folders.pick())!;
    expect(await folders.ensureAccess(folder)).toBe(true);
    await folders.write(folder, { write: new Map([["a.json", bytes(1)]]), remove: [] });
    await folders.write(folder, {
      write: new Map([["decks/b.json", bytes(2)]]),
      remove: ["a.json"],
    });
    expect(await folders.read(folder)).toEqual(new Map([["decks/b.json", bytes(2)]]));
  });

  it("forgets a folder", async () => {
    const folders = createMemoryFolders();
    const folder = (await folders.pick())!;
    await folders.forget(folder);
    expect(await folders.ensureAccess(folder)).toBe(false);
    await expect(folders.read(folder)).rejects.toThrow(/not known/);
  });
});
