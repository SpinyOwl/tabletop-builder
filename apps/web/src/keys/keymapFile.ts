import { cleanOverrides, type KeymapOverrides } from "../keymap/keymapStore";

const FORMAT = "ttb-keymap";
const VERSION = 1;

export const KEYMAP_FILE_NAME = "tabletop-builder-keys.json";

/** The user's keys as a file to keep or carry to another browser. */
export function keymapToJson(overrides: KeymapOverrides): string {
  return JSON.stringify({ format: FORMAT, version: VERSION, keys: overrides }, null, 2);
}

/** Reads a keys file; unknown actions and bad keys are dropped. Throws on another kind of file. */
export function keymapFromJson(text: string): KeymapOverrides {
  const data: unknown = JSON.parse(text);
  if (!data || typeof data !== "object" || (data as { format?: unknown }).format !== FORMAT) {
    throw new Error("not a keymap");
  }
  return cleanOverrides((data as { keys?: unknown }).keys);
}
