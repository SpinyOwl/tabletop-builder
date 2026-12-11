import { describe, expect, it } from "vitest";
import { conflictsOf } from "../keymap/conflicts";
import { keysOf } from "../keymap/keymapStore";
import { HOTKEYS } from "../keymap/catalog";
import { keymapFromJson, keymapToJson } from "./keymapFile";
import { KEYMAP_PRESETS, presetOf } from "./presets";

describe("keys file", () => {
  it("round-trips the user's keys", () => {
    const keys = { "app.palette": ["CmdOrCtrl+J"], "editor.tool.rect": [] };
    expect(keymapFromJson(keymapToJson(keys))).toEqual(keys);
  });

  it("refuses another kind of JSON and drops what it doesn't know", () => {
    expect(() => keymapFromJson('{"name":"Spells"}')).toThrow();
    expect(() => keymapFromJson("not json")).toThrow();
    expect(
      keymapFromJson('{"format":"ttb-keymap","keys":{"x":["F1"],"app.export":["F2"]}}'),
    ).toEqual({ "app.export": ["F2"] });
  });
});

describe("presets", () => {
  it("are clean and conflict-free", () => {
    for (const preset of KEYMAP_PRESETS) {
      for (const a of HOTKEYS) {
        for (const k of keysOf(preset.overrides, a.id)) {
          expect(conflictsOf(preset.overrides, a.id, k), `${preset.id}: ${a.id} ${k}`).toEqual([]);
        }
      }
      expect(keymapFromJson(keymapToJson(preset.overrides))).toEqual(preset.overrides);
    }
  });

  it("recognises the current keys as a preset, else none", () => {
    expect(presetOf({})?.id).toBe("default");
    expect(presetOf(KEYMAP_PRESETS[1]!.overrides)?.id).toBe("figma");
    expect(presetOf({ "app.palette": ["F1"] })).toBeUndefined();
  });
});
