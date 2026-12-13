import type { MessageKey } from "../i18n/messages";
import type { ChordText } from "./chord";

/**
 * Where a shortcut works. A scope is active together with its parents, so a
 * key can't mean two things in a scope and one of its parents.
 */
export type HotkeyScope =
  "global" | "workbench" | "tree" | "editor" | "map" | "deck" | "viewer" | "table" | "play";

const SCOPE_PARENT: Record<HotkeyScope, HotkeyScope | undefined> = {
  global: undefined,
  workbench: "global",
  tree: "workbench",
  editor: "workbench",
  map: "editor",
  deck: "workbench",
  viewer: "workbench",
  table: "workbench",
  play: "workbench",
};

/** Scopes in the order the hotkeys page lists them. */
export const HOTKEY_SCOPES = Object.keys(SCOPE_PARENT) as HotkeyScope[];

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
  { id: "app.hotkeys", scope: "global", label: "keys.title", keys: ["CmdOrCtrl+/"] },
  { id: "app.cheatSheet", scope: "global", label: "keys.cheatSheet", keys: ["?"] },
  { id: "app.export", scope: "workbench", label: "print.export", keys: ["CmdOrCtrl+P"] },
  { id: "app.undo", scope: "workbench", label: "editor.undo", keys: ["CmdOrCtrl+Z"] },
  {
    id: "app.redo",
    scope: "workbench",
    label: "editor.redo",
    keys: ["CmdOrCtrl+Shift+Z", "CmdOrCtrl+Y"],
  },
  {
    id: "tabs.close",
    scope: "workbench",
    label: "workbench.closeTab",
    keys: ["CmdOrCtrl+W", "Alt+W"],
  },
  { id: "tabs.next", scope: "workbench", label: "keys.nextTab", keys: ["Ctrl+Tab"] },
  { id: "tabs.previous", scope: "workbench", label: "keys.previousTab", keys: ["Ctrl+Shift+Tab"] },
  { id: "lang.next", scope: "workbench", label: "keys.nextLanguage", keys: ["Alt+L"] },
  {
    id: "lang.previous",
    scope: "workbench",
    label: "keys.previousLanguage",
    keys: ["Alt+Shift+L"],
  },
  { id: "panels.explorer", scope: "workbench", label: "menu.explorer", keys: ["CmdOrCtrl+B"] },
  {
    id: "panels.properties",
    scope: "workbench",
    label: "workbench.properties",
    keys: ["CmdOrCtrl+Alt+B"],
  },
  { id: "source.toggle", scope: "workbench", label: "source.toggle", keys: ["CmdOrCtrl+U"] },
  { id: "tree.rename", scope: "tree", label: "tree.rename", keys: ["F2"] },
  { id: "tree.remove", scope: "tree", label: "common.delete", keys: ["Delete"] },
  { id: "editor.play", scope: "editor", label: "play.open", keys: ["F5"] },
  { id: "editor.tool.select", scope: "editor", label: "tool.select", keys: ["V"] },
  { id: "editor.tool.hand", scope: "editor", label: "tool.hand", keys: ["H"] },
  { id: "editor.tool.rect", scope: "editor", label: "tool.rect", keys: ["R"] },
  { id: "editor.tool.ellipse", scope: "editor", label: "tool.ellipse", keys: ["E"] },
  { id: "editor.tool.text", scope: "editor", label: "tool.text", keys: ["T"] },
  { id: "editor.tool.image", scope: "editor", label: "tool.image", keys: ["I"] },
  { id: "editor.tool.brush", scope: "editor", label: "tool.brush", keys: ["B"] },
  { id: "editor.tool.cellEraser", scope: "editor", label: "tool.cellEraser", keys: ["X"] },
  { id: "editor.tool.cellLabel", scope: "editor", label: "tool.cellLabel", keys: ["L"] },
  { id: "shape.tool.pen", scope: "editor", label: "shape.tool.pen", keys: ["P"] },
  { id: "shape.tool.polygon", scope: "editor", label: "shape.tool.polygon", keys: ["Y"] },
  { id: "editor.insert.fold", scope: "editor", label: "dieline.fold", keys: [] },
  { id: "editor.insert.cut", scope: "editor", label: "dieline.cut", keys: [] },
  { id: "editor.insert.hole", scope: "editor", label: "node.hole", keys: [] },
  { id: "editor.insert.outline", scope: "editor", label: "node.outline", keys: [] },
  { id: "editor.insert.textOnArc", scope: "editor", label: "node.textOnArc", keys: [] },
  { id: "editor.insert.repeat", scope: "editor", label: "node.repeat", keys: [] },
  { id: "editor.insert.grid", scope: "editor", label: "node.grid", keys: [] },
  { id: "editor.insert.track", scope: "editor", label: "node.track", keys: [] },
  { id: "editor.insert.gear", scope: "editor", label: "node.gear", keys: [] },
  { id: "editor.insert.html", scope: "editor", label: "node.html", keys: [] },
  { id: "editor.insert.dial", scope: "editor", label: "insert.dial", keys: [] },
  { id: "editor.insert.slider", scope: "editor", label: "insert.slider", keys: [] },
  { id: "editor.insert.window", scope: "editor", label: "insert.window", keys: [] },
  { id: "editor.duplicate", scope: "editor", label: "keys.duplicate", keys: ["CmdOrCtrl+D"] },
  { id: "editor.group", scope: "editor", label: "keys.group", keys: ["CmdOrCtrl+G"] },
  { id: "editor.makePart", scope: "editor", label: "parts.make", keys: ["CmdOrCtrl+Shift+P"] },
  {
    id: "editor.toPlyAbove",
    scope: "editor",
    label: "plies.toAbove",
    keys: ["CmdOrCtrl+Alt+ArrowUp"],
  },
  {
    id: "editor.toPlyBelow",
    scope: "editor",
    label: "plies.toBelow",
    keys: ["CmdOrCtrl+Alt+ArrowDown"],
  },
  { id: "editor.toNewPly", scope: "editor", label: "plies.toNew", keys: [] },
  { id: "editor.selectAll", scope: "editor", label: "menu.selectAll", keys: ["CmdOrCtrl+A"] },
  { id: "editor.fit", scope: "editor", label: "editor.fit", keys: ["CmdOrCtrl+0"] },
  { id: "editor.delete", scope: "editor", label: "common.delete", keys: ["Delete", "Backspace"] },
  { id: "editor.deselect", scope: "editor", label: "keys.deselect", keys: ["Escape"], fixed: true },
  {
    id: "editor.nudgeLeft",
    scope: "editor",
    label: "keys.nudgeLeft",
    keys: ["ArrowLeft", "Shift+ArrowLeft"],
    fixed: true,
  },
  {
    id: "editor.nudgeRight",
    scope: "editor",
    label: "keys.nudgeRight",
    keys: ["ArrowRight", "Shift+ArrowRight"],
    fixed: true,
  },
  {
    id: "editor.nudgeUp",
    scope: "editor",
    label: "keys.nudgeUp",
    keys: ["ArrowUp", "Shift+ArrowUp"],
    fixed: true,
  },
  {
    id: "editor.nudgeDown",
    scope: "editor",
    label: "keys.nudgeDown",
    keys: ["ArrowDown", "Shift+ArrowDown"],
    fixed: true,
  },
  { id: "map.terrain1", scope: "map", label: "keys.terrain1", keys: ["1"] },
  { id: "map.terrain2", scope: "map", label: "keys.terrain2", keys: ["2"] },
  { id: "map.terrain3", scope: "map", label: "keys.terrain3", keys: ["3"] },
  { id: "map.terrain4", scope: "map", label: "keys.terrain4", keys: ["4"] },
  { id: "map.terrain5", scope: "map", label: "keys.terrain5", keys: ["5"] },
  { id: "map.terrain6", scope: "map", label: "keys.terrain6", keys: ["6"] },
  { id: "map.terrain7", scope: "map", label: "keys.terrain7", keys: ["7"] },
  { id: "map.terrain8", scope: "map", label: "keys.terrain8", keys: ["8"] },
  { id: "map.terrain9", scope: "map", label: "keys.terrain9", keys: ["9"] },
  { id: "map.terrainOff", scope: "map", label: "keys.terrainOff", keys: ["0"] },
  { id: "map.brushSmaller", scope: "map", label: "keys.brushSmaller", keys: ["["] },
  { id: "map.brushBigger", scope: "map", label: "keys.brushBigger", keys: ["]"] },
  { id: "map.fill", scope: "map", label: "keys.brushFill", keys: ["G"] },
  {
    id: "deck.open",
    scope: "deck",
    label: "deck.openLarge",
    keys: ["Enter", "Space"],
    fixed: true,
  },
  { id: "deck.edit", scope: "deck", label: "deck.editTemplate", keys: ["F2", "E"] },
  { id: "deck.copyMore", scope: "deck", label: "deck.copyMore", keys: ["Plus", "="] },
  { id: "deck.copyLess", scope: "deck", label: "deck.copyLess", keys: ["-"] },
  { id: "deck.remove", scope: "deck", label: "deck.removeFromDeck", keys: ["Delete"] },
  {
    id: "viewer.previous",
    scope: "viewer",
    label: "keys.previous",
    keys: ["ArrowLeft"],
    fixed: true,
  },
  { id: "viewer.next", scope: "viewer", label: "keys.next", keys: ["ArrowRight"], fixed: true },
  { id: "viewer.flip", scope: "viewer", label: "keys.flip", keys: ["Space"] },
  { id: "viewer.zoomIn", scope: "viewer", label: "keys.zoomIn", keys: ["Plus", "="] },
  { id: "viewer.zoomOut", scope: "viewer", label: "keys.zoomOut", keys: ["-"] },
  { id: "viewer.fit", scope: "viewer", label: "editor.fit", keys: ["0"] },
  { id: "viewer.close", scope: "viewer", label: "keys.close", keys: ["Escape"], fixed: true },
  { id: "table.edit", scope: "table", label: "keys.editCell", keys: ["F2"] },
  { id: "table.clear", scope: "table", label: "keys.clearCells", keys: ["Delete", "Backspace"] },
  { id: "table.fillDown", scope: "table", label: "keys.fillDown", keys: ["CmdOrCtrl+D"] },
  {
    id: "table.insertRowAbove",
    scope: "table",
    label: "table.insertRowAbove",
    keys: ["CmdOrCtrl+Shift+Enter"],
  },
  {
    id: "table.insertRowBelow",
    scope: "table",
    label: "table.insertRowBelow",
    keys: ["CmdOrCtrl+Enter"],
  },
  {
    id: "play.increase",
    scope: "play",
    label: "keys.turnForward",
    keys: ["ArrowUp", "ArrowRight"],
    fixed: true,
  },
  {
    id: "play.decrease",
    scope: "play",
    label: "keys.turnBack",
    keys: ["ArrowDown", "ArrowLeft"],
    fixed: true,
  },
] as const satisfies readonly HotkeyAction[];

export type HotkeyId = (typeof HOTKEYS)[number]["id"];

export const MAX_KEYS_PER_ACTION = 2;

const BY_ID = new Map<string, HotkeyAction>(HOTKEYS.map((a) => [a.id, a]));

export function hotkeyAction(id: string): HotkeyAction | undefined {
  return BY_ID.get(id);
}
