import type { TextPlace } from "@ttb/core";

/** Tab path (with query) that shows where a text lives: its table row or resource tab. */
export function sourcePath(place: TextPlace): string {
  if (place.kind === "cell") return `t/${place.table}?row=${encodeURIComponent(place.row)}`;
  return place.kind === "variable" ? "resources/variables" : "resources/keywords";
}
