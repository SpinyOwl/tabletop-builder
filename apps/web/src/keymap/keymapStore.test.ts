import { afterEach, describe, expect, it } from "vitest";
import { conflictsOf } from "./conflicts";
import { HOTKEYS } from "./catalog";
import { cleanOverrides, keysOf, useKeymap } from "./keymapStore";
import { normalizeChord } from "./chord";

afterEach(() => useKeymap.getState().replaceAll({}));

describe("keymap catalogue", () => {
  it("has unique ids and default keys in their one spelling", () => {
    expect(new Set(HOTKEYS.map((a) => a.id)).size).toBe(HOTKEYS.length);
    for (const a of HOTKEYS) for (const k of a.keys) expect(normalizeChord(k)).toBe(k);
  });

  it("has no conflicts among the defaults", () => {
    for (const a of HOTKEYS) for (const k of a.keys) expect(conflictsOf({}, a.id, k)).toEqual([]);
  });
});

describe("keymap overrides", () => {
  it("uses the user's keys, else the defaults", () => {
    useKeymap.getState().setKeys("app.export", ["CmdOrCtrl+E"]);
    const { overrides } = useKeymap.getState();
    expect(keysOf(overrides, "app.export")).toEqual(["CmdOrCtrl+E"]);
    expect(keysOf(overrides, "app.palette")).toEqual(["CmdOrCtrl+K"]);
  });

  it("keeps an empty list as unbound and resets one action", () => {
    useKeymap.getState().setKeys("app.export", []);
    expect(keysOf(useKeymap.getState().overrides, "app.export")).toEqual([]);
    useKeymap.getState().reset("app.export");
    expect(keysOf(useKeymap.getState().overrides, "app.export")).toEqual(["CmdOrCtrl+P"]);
  });

  it("is saved for the next visit", () => {
    useKeymap.getState().setKeys("app.palette", ["CmdOrCtrl+J"]);
    expect(JSON.parse(localStorage.getItem("ttb:keymap")!)).toEqual({
      "app.palette": ["CmdOrCtrl+J"],
    });
  });

  it("drops unknown actions, bad keys, repeats and keys past two", () => {
    expect(
      cleanOverrides({
        nope: ["F1"],
        "app.palette": ["Shift+Alt+CmdOrCtrl+J", "bad key", "CmdOrCtrl+Alt+Shift+J", "F2", "F3"],
        "app.export": "F4",
      }),
    ).toEqual({ "app.palette": ["CmdOrCtrl+Alt+Shift+J", "F2"] });
    expect(cleanOverrides(null)).toEqual({});
  });
});

describe("conflicts", () => {
  it("finds an action in an overlapping scope with the same key", () => {
    expect(conflictsOf({}, "app.export", "CmdOrCtrl+K")).toEqual(["app.palette"]);
    expect(conflictsOf({ "app.palette": [] }, "app.export", "CmdOrCtrl+K")).toEqual([]);
  });
});

describe("setting keys", () => {
  it("drops the override when the keys are the defaults again", () => {
    useKeymap.getState().setKeys("app.palette", ["F1"]);
    useKeymap.getState().setKeys("app.palette", ["CmdOrCtrl+K"]);
    expect(useKeymap.getState().overrides).toEqual({});
  });

  it("leaves fixed actions alone", () => {
    useKeymap.getState().setKeys("editor.deselect", []);
    expect(useKeymap.getState().overrides).toEqual({});
  });
});
