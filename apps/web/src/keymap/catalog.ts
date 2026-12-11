import type { MessageKey } from "../i18n/messages";
import type { ChordText } from "./chord";

/**
 * Where a shortcut works. A scope is active together with its parents, so a
 * key can't mean two things in a scope and one of its parents.
 */
export type HotkeyScope = "global" | "workbench";

const SCOPE_PARENT: Record<HotkeyScope, HotkeyScope | undefined> = {
  global: undefined,
  workbench: "global",
};

function lineage(scope: HotkeyScope): HotkeyScope[] {
  const parent = SCOPE_PARENT[scope];
  return parent ? [scope, ...lineage(parent)] : [scope];
}

/** True when both scopes can be active at once: the same one, or one inside the other. */
export function scopesOverlap(a: HotkeyScope, b: HotkeyScope): boolean {
  return lineage(a).includes(b) || lineage(b).includes(a);
}

export interface HotkeyAction {
  id: string;
  scope: HotkeyScope;
  label: MessageKey;
  /** Default shortcuts, at most two. */
  keys: readonly ChordText[];
  /** Navigation keys (Esc, Enter, arrows…) are listed but can't be rebound. */
  fixed?: boolean;
}

/** Every keyboard shortcut of the app, with its default keys. */
export const HOTKEYS = [
  { id: "app.palette", scope: "global", label: "palette.title", keys: ["CmdOrCtrl+K"] },
  { id: "app.export", scope: "workbench", label: "print.export", keys: ["CmdOrCtrl+P"] },
] as const satisfies readonly HotkeyAction[];

export type HotkeyId = (typeof HOTKEYS)[number]["id"];

export const MAX_KEYS_PER_ACTION = 2;

const BY_ID = new Map<string, HotkeyAction>(HOTKEYS.map((a) => [a.id, a]));

export function hotkeyAction(id: string): HotkeyAction | undefined {
  return BY_ID.get(id);
}
