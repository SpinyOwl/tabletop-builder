import { describe, expect, it } from "vitest";
import { baseName, joinPath, mimeOf, parentPath, stemName } from "./paths";

describe("desktop paths", () => {
  it("handles Windows and POSIX paths", () => {
    expect(joinPath("C:\\Games\\duel\\", "tables/a.csv")).toBe("C:\\Games\\duel/tables/a.csv");
    expect(baseName("C:\\Games\\duel")).toBe("duel");
    expect(baseName("/home/a/duel/")).toBe("duel");
    expect(parentPath("C:\\Games\\duel/tables/a.csv")).toBe("C:\\Games\\duel/tables");
    expect(stemName("/d/Duel.v2.ttb")).toBe("Duel.v2");
  });

  it("guesses the MIME type from the extension", () => {
    expect(mimeOf("hero.JPG")).toBe("image/jpeg");
    expect(mimeOf("notes")).toBe("");
  });
});
