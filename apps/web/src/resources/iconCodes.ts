import type { Icon } from "@ttb/core";

const INVALID_CHARS = /[^a-z0-9_+-]+/gi;

/** Characters allowed in an :icon: code. */
export function cleanIconCode(raw: string): string {
  return raw.replace(INVALID_CHARS, "");
}

/** A free icon code derived from a file name: "Fire Bolt.svg" → "fire_bolt". */
export function iconCodeFor(fileName: string, taken: readonly Icon[]): string {
  const stem = fileName.replace(/\.[^.]+$/, "").toLowerCase();
  const base = stem.replace(INVALID_CHARS, "_").replace(/^_+|_+$/g, "") || "icon";
  let code = base;
  for (let i = 2; taken.some((icon) => icon.code === code); i++) code = `${base}${i}`;
  return code;
}
