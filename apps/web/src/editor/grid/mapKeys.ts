import type { Terrain } from "@ttb/core";
import type { HotkeyId } from "../../keymap/catalog";
import type { BrushSize, EditorState } from "../editorStore";
import { OFF } from "./terrains";

/** The keys that pick the first nine terrains of the palette, in order. */
export const TERRAIN_KEYS = [
  "map.terrain1",
  "map.terrain2",
  "map.terrain3",
  "map.terrain4",
  "map.terrain5",
  "map.terrain6",
  "map.terrain7",
  "map.terrain8",
  "map.terrain9",
] as const satisfies readonly HotkeyId[];

export interface MapKeyContext {
  editor: EditorState;
  terrains: readonly Terrain[];
}

/** Returns false to let the key press go on. */
type MapAction = (ctx: MapKeyContext) => unknown;

/** Paints with `value` from now on, with the brush even if the eraser was active. */
function paintWith(editor: EditorState, value: string): void {
  editor.setBrush(value);
  editor.setTool("brush");
}

const pickTerrain =
  (index: number): MapAction =>
  ({ editor, terrains }) => {
    const terrain = terrains[index];
    if (!terrain) return false;
    paintWith(editor, terrain.id);
  };

const resize =
  (step: 1 | -1): MapAction =>
  ({ editor }) =>
    editor.setBrushSize(Math.min(3, Math.max(1, editor.brushSize + step)) as BrushSize);

/** What the map keys do while the brush or the cell eraser is active. */
export const MAP_ACTIONS: Partial<Record<HotkeyId, MapAction>> = {
  ...Object.fromEntries(TERRAIN_KEYS.map((id, i) => [id, pickTerrain(i)])),
  "map.terrainOff": ({ editor }) => paintWith(editor, OFF),
  "map.brushSmaller": resize(-1),
  "map.brushBigger": resize(1),
  "map.fill": ({ editor }) => editor.setBrushMode("fill"),
};
