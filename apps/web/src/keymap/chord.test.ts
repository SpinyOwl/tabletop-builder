import { describe, expect, it } from "vitest";
import { chordFromEvent, chordLabel, chordMatches, normalizeChord, parseChord } from "./chord";

const press = (init: KeyboardEventInit) => new KeyboardEvent("keydown", init);
const matches = (text: string, init: KeyboardEventInit) =>
  chordMatches(parseChord(text)!, press(init));

describe("chord text", () => {
  it("reads modifiers and a key", () => {
    expect(parseChord("CmdOrCtrl+Shift+Z")).toEqual({
      mod: true,
      ctrl: false,
      alt: false,
      shift: true,
      key: "Z",
    });
  });

  it("refuses unknown modifiers and keys", () => {
    expect(parseChord("Hyper+Z")).toBeUndefined();
    expect(parseChord("CmdOrCtrl+")).toBeUndefined();
    expect(parseChord("z")).toBeUndefined();
    expect(parseChord("Ctrl+у")).toBeUndefined();
  });

  it("writes one spelling: modifiers in order, no Shift on a character", () => {
    expect(normalizeChord("Shift+Alt+CmdOrCtrl+B")).toBe("CmdOrCtrl+Alt+Shift+B");
    expect(normalizeChord("Shift+?")).toBe("?");
  });
});

describe("matching a key press", () => {
  it("goes by key position for letters, so another layout works", () => {
    expect(matches("CmdOrCtrl+Z", { key: "я", code: "KeyZ", ctrlKey: true })).toBe(true);
    expect(matches("CmdOrCtrl+Z", { key: "z", code: "KeyZ", metaKey: true })).toBe(true);
  });

  it("falls back to the typed letter when the press has no code", () => {
    expect(matches("CmdOrCtrl+K", { key: "k", ctrlKey: true })).toBe(true);
  });

  it("needs exactly the chord's modifiers", () => {
    expect(matches("CmdOrCtrl+P", { key: "P", code: "KeyP", ctrlKey: true, shiftKey: true })).toBe(
      false,
    );
    expect(matches("V", { key: "v", code: "KeyV", ctrlKey: true })).toBe(false);
    expect(matches("CmdOrCtrl+Alt+B", { key: "b", code: "KeyB", ctrlKey: true })).toBe(false);
    expect(matches("Ctrl+Tab", { key: "Tab", code: "Tab", metaKey: true })).toBe(false);
  });

  it("matches characters typed or by their US key, with Shift implied", () => {
    expect(matches("Plus", { key: "+", code: "Equal", shiftKey: true })).toBe(true);
    expect(matches("Plus", { key: "+", code: "NumpadAdd" })).toBe(true);
    expect(matches("?", { key: ",", code: "Slash", shiftKey: true })).toBe(true);
    expect(matches("CmdOrCtrl+/", { key: ".", code: "Slash", ctrlKey: true })).toBe(true);
  });

  it("knows named keys", () => {
    expect(matches("Space", { key: " ", code: "Space" })).toBe(true);
    expect(matches("F5", { key: "F5", code: "F5" })).toBe(true);
    expect(matches("Shift+F10", { key: "F10", code: "F10" })).toBe(false);
  });
});

describe("recording a shortcut", () => {
  it("records the key position and the modifiers", () => {
    expect(chordFromEvent(press({ key: "я", code: "KeyZ", ctrlKey: true }), false)).toBe(
      "CmdOrCtrl+Z",
    );
    expect(chordFromEvent(press({ key: "z", code: "KeyZ", metaKey: true }), true)).toBe(
      "CmdOrCtrl+Z",
    );
    expect(chordFromEvent(press({ key: "?", code: "Slash", shiftKey: true }), false)).toBe("?");
  });

  it("waits while only a modifier is down", () => {
    expect(
      chordFromEvent(press({ key: "Control", code: "ControlLeft", ctrlKey: true }), false),
    ).toBe(undefined);
  });
});

describe("labels", () => {
  it("reads as people write shortcuts", () => {
    expect(chordLabel("CmdOrCtrl+Shift+Z", false)).toBe("Ctrl+Shift+Z");
    expect(chordLabel("CmdOrCtrl+Alt+B", true)).toBe("⌘+⌥+B");
    expect(chordLabel("Plus", false)).toBe("+");
    expect(chordLabel("ArrowLeft", false)).toBe("←");
  });
});
