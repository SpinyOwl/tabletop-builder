import type { MessageKey } from "../i18n/messages";
import type { KeymapOverrides } from "../keymap/keymapStore";

export interface KeymapPreset {
  id: string;
  label: MessageKey;
  /** Differences from the default keys. */
  overrides: KeymapOverrides;
}

/** Ready key sets for people used to other editors. */
export const KEYMAP_PRESETS: readonly KeymapPreset[] = [
  { id: "default", label: "keys.preset.default", overrides: {} },
  {
    id: "figma",
    label: "keys.preset.figma",
    overrides: {
      "editor.tool.ellipse": ["O"],
      "editor.tool.image": ["CmdOrCtrl+Shift+K"],
      "editor.fit": ["Shift+1"],
      "editor.makePart": ["CmdOrCtrl+Alt+K"],
    },
  },
  {
    id: "photoshop",
    label: "keys.preset.photoshop",
    overrides: {
      "editor.tool.rect": ["U"],
      "editor.tool.ellipse": ["Shift+U"],
      "editor.tool.cellEraser": ["E"],
      "editor.duplicate": ["CmdOrCtrl+J"],
    },
  },
];

function sameOverrides(a: KeymapOverrides, b: KeymapOverrides): boolean {
  const ids = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof KeymapOverrides>;
  return [...ids].every(
    (id) => (a[id] ?? []).join(" ") === (b[id] ?? []).join(" ") && id in a === id in b,
  );
}

/** The preset the current keys are, if they are one. */
export function presetOf(overrides: KeymapOverrides): KeymapPreset | undefined {
  return KEYMAP_PRESETS.find((p) => sameOverrides(p.overrides, overrides));
}
