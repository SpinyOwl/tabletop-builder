import { useEffect, useRef } from "react";
import { useActiveHotkeys } from "./activeHotkeys";
import type { HotkeyId } from "./catalog";
import { chordMatches, parseChord } from "./chord";
import { keysOf, useKeymap, type KeymapOverrides } from "./keymapStore";

/** A handler returns false to let the key press go on, e.g. when it had nothing to act on. */
export type HotkeyHandlers = Partial<Record<HotkeyId, (e: KeyboardEvent) => unknown>>;

export interface HotkeyOptions {
  /** Off while e.g. nothing it acts on is shown. Default true. */
  enabled?: boolean;
  /**
   * In a text field Ctrl/⌘ shortcuts and Esc still work and plain keys type;
   * "none" leaves every key to the field.
   */
  inTextFields?: "withModifier" | "none";
}

function isEditingText(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement && !!target.closest("input, textarea, select, [contenteditable]")
  );
}

/** The action whose current shortcut is this key press. */
export function pressedAction(
  e: KeyboardEvent,
  ids: readonly HotkeyId[],
  overrides: KeymapOverrides,
): HotkeyId | undefined {
  return ids.find((id) =>
    keysOf(overrides, id).some((text) => {
      const chord = parseChord(text);
      return !!chord && chordMatches(chord, e);
    }),
  );
}

function allowedInTextField(e: KeyboardEvent, mode: HotkeyOptions["inTextFields"]): boolean {
  return mode !== "none" && (e.ctrlKey || e.metaKey || e.key === "Escape");
}

/**
 * Runs the handler of the action whose shortcut was pressed, while mounted.
 * Shortcuts come from the keymap at the moment of the press, so a rebinding
 * works at once.
 */
export function useHotkeys(handlers: HotkeyHandlers, options: HotkeyOptions = {}) {
  const { enabled = true, inTextFields = "withModifier" } = options;
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (isEditingText(e.target) && !allowedInTextField(e, inTextFields)) return;
      const ids = Object.keys(latest.current) as HotkeyId[];
      const id = pressedAction(e, ids, useKeymap.getState().overrides);
      const run = id && latest.current[id];
      if (run && run(e) !== false) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, inTextFields]);
  useAnnounce(enabled ? (Object.keys(handlers) as HotkeyId[]) : []);
}

/** Tells the cheat sheet which actions are handled while mounted. */
function useAnnounce(ids: readonly HotkeyId[]) {
  const key = [...ids].sort().join(" ");
  useEffect(() => {
    if (!key) return;
    const list = key.split(" ") as HotkeyId[];
    useActiveHotkeys.getState().add(list);
    return () => useActiveHotkeys.getState().remove(list);
  }, [key]);
}
