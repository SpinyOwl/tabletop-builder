import { afterEach, describe, expect, it } from "vitest";
import { localFolderLinks } from "./folderLinks";

afterEach(() => localStorage.clear());

describe("folder links", () => {
  it("keeps links across instances and removes them", () => {
    localFolderLinks().set("p1", { id: "f1", name: "Spells" });
    const links = localFolderLinks();
    expect(links.get("p1")).toEqual({ id: "f1", name: "Spells" });
    links.remove("p1");
    expect(localFolderLinks().get("p1")).toBeUndefined();
  });
});
