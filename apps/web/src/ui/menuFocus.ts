import type { KeyboardEvent } from "react";

export const ENTRIES_SELECTOR =
  '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';

/** ↑ ↓ Home End move focus between the menu's entries. */
export function moveFocus(e: KeyboardEvent<HTMLElement>) {
  const entries = [...e.currentTarget.querySelectorAll<HTMLElement>(ENTRIES_SELECTOR)];
  const at = entries.indexOf(document.activeElement as HTMLElement);
  const next = {
    ArrowDown: (at + 1) % entries.length,
    ArrowUp: (at - 1 + entries.length) % entries.length,
    Home: 0,
    End: entries.length - 1,
  }[e.key];
  if (next === undefined) return;
  e.preventDefault();
  entries[next]?.focus();
}
