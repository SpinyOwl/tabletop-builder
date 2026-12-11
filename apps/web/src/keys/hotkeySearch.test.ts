import { describe, expect, it } from "vitest";
import { HOTKEYS } from "../keymap/catalog";
import { matchHotkeys } from "./hotkeySearch";

const text = (a: (typeof HOTKEYS)[number]) => ({ name: a.id.replace(/\./g, " "), keys: a.keys });

describe("hotkey search", () => {
  it("keeps everything for an empty query", () => {
    expect(matchHotkeys(HOTKEYS, "  ", text)).toHaveLength(HOTKEYS.length);
  });

  it("needs every word in the name", () => {
    expect(matchHotkeys(HOTKEYS, "tool rect", text).map((a) => a.id)).toEqual(["editor.tool.rect"]);
  });

  it("matches a whole key, any case", () => {
    expect(matchHotkeys(HOTKEYS, "cmdorctrl+k", text).map((a) => a.id)).toEqual(["app.palette"]);
  });
});
