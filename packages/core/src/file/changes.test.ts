import { describe, expect, it } from "vitest";
import { diffFiles } from "./changes";

const b = (...values: number[]) => new Uint8Array(values);

describe("diffFiles", () => {
  it("writes new and changed files and removes the ones that are gone", () => {
    const before = new Map([
      ["same.json", b(1)],
      ["changed.json", b(1)],
      ["gone.json", b(1)],
    ]);
    const after = new Map([
      ["same.json", b(1)],
      ["changed.json", b(2)],
      ["new.json", b(3)],
    ]);
    const { write, remove } = diffFiles(before, after);
    expect([...write.keys()]).toEqual(["changed.json", "new.json"]);
    expect(remove).toEqual(["gone.json"]);
  });
});
