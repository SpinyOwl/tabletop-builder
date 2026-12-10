import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { createDesktopPlatform } from "./index";
import { fakeDesktopApi } from "./test/fakeApi";

describe("desktop platform", () => {
  it("lists system fonts and reads the file of the nearest face", async () => {
    const { fonts } = createDesktopPlatform(fakeDesktopApi().api);
    expect(await fonts.listSystemFonts()).toEqual(["Georgia", "Segoe UI"]);
    const bold = await fonts.loadSystemFont!({ family: "Georgia", weight: 700, italic: false });
    expect(bold).toEqual({
      postscriptName: "Georgia-Bold",
      bytes: new TextEncoder().encode("Georgia-Bold"),
    });
    expect(
      await fonts.loadSystemFont!({ family: "Nope", weight: 400, italic: false }),
    ).toBeUndefined();
  });
});
