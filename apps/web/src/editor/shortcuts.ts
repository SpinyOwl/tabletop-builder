import type { Component } from "@ttb/core";
import type { HotkeyId } from "../keymap/catalog";
import { useHotkeys, type HotkeyHandlers } from "../keymap/useHotkeys";
import type { ProjectStoreHook } from "../state/projectStore";
import {
  deleteNodes,
  duplicateNodes,
  getComponent,
  groupNodes,
  moveNodes,
  sideRoot,
} from "./commands";
import { useEditor, type EditorState } from "./editorStore";
import { isPaintTool } from "./canvas/paint";
import { hasGrid } from "./grid/brush";
import { MAP_ACTIONS, type MapKeyContext } from "./grid/mapKeys";
import type { Recipe } from "./preview/editTarget";
import { makePartFromSelection } from "./parts/partActions";
import { TOOLS } from "./tools";
import { fitView, viewportSize } from "./view";

interface ShortcutContext {
  editor: EditorState;
  project: ReturnType<ProjectStoreHook["getState"]>;
  componentId: string;
  placeImage(): void;
  /** Applies a change: to the component, or to a variant's or card's differences. */
  edit(recipe: Recipe): void;
  /** The project store itself: part edits always go to the component. */
  store: ReturnType<ProjectStoreHook["getState"]>;
  /** Name of a new part in the UI language. */
  partName: string;
}

/** Returns false to let the key press go on (e.g. arrows with nothing selected). */
type Action = (ctx: ShortcutContext, e: KeyboardEvent) => unknown;

const NUDGE_BIG_MM = 5;

function editComponent(ctx: ShortcutContext, fn: (c: Component) => void) {
  ctx.edit((d) => fn(getComponent(d, ctx.componentId)!));
}

function current(ctx: ShortcutContext): Component {
  return getComponent(ctx.project.project!, ctx.componentId)!;
}

/** Runs `action` only while something is selected. */
const onSelection =
  (action: Action): Action =>
  (ctx, e) =>
    ctx.editor.selection.length ? action(ctx, e) : false;

const duplicate: Action = (ctx) => {
  const { side, selection, select } = ctx.editor;
  let created: string[] = [];
  editComponent(ctx, (c) => (created = duplicateNodes(c, side, selection)));
  select(created);
};

const group: Action = (ctx) => {
  const { side, selection, select } = ctx.editor;
  let id: string | undefined;
  editComponent(ctx, (c) => (id = groupNodes(c, side, selection)));
  if (id) select([id]);
};

const makePart: Action = (ctx) => {
  const { side, selection, select } = ctx.editor;
  if (side !== "face" || !selection.length) return;
  let ids = selection;
  ctx.store.update((d) => {
    ids = makePartFromSelection(d, ctx.componentId, selection, ctx.partName);
  });
  select(ids);
};

const selectAll: Action = (ctx) => {
  const root = sideRoot(current(ctx), ctx.editor.side);
  ctx.editor.select(root?.children.filter((n) => !n.locked).map((n) => n.id) ?? []);
};

const fit: Action = (ctx) => {
  const size = viewportSize();
  if (size) fitView(current(ctx), ctx.editor.sideView, size, ctx.editor.setView);
};

const remove: Action = (ctx) => {
  const { side, selection, select } = ctx.editor;
  editComponent(ctx, (c) => deleteNodes(c, side, selection));
  select([]);
};

const nudge =
  (ux: number, uy: number): Action =>
  (ctx, e) => {
    const { side, selection, snap } = ctx.editor;
    const step = e.shiftKey ? NUDGE_BIG_MM : snap || 0.5;
    editComponent(ctx, (c) => moveNodes(c, side, selection, ux * step, uy * step));
  };

/** Esc also reaches dialogs and menus above the canvas. */
const deselect: Action = (ctx) => {
  ctx.editor.select([]);
  ctx.editor.setTool("select");
  return false;
};

/** Map keys work while the brush or the cell eraser is active on a component with a grid. */
const onMap =
  (action: (ctx: MapKeyContext) => unknown): Action =>
  (ctx) => {
    if (!isPaintTool(ctx.editor.tool) || !hasGrid(current(ctx))) return false;
    return action({ editor: ctx.editor, terrains: ctx.project.project!.terrains });
  };

const ACTIONS: Partial<Record<HotkeyId, Action>> = {
  "app.undo": (ctx) => ctx.project.undo(),
  "app.redo": (ctx) => ctx.project.redo(),
  "editor.duplicate": duplicate,
  "editor.group": group,
  "editor.makePart": makePart,
  "editor.selectAll": selectAll,
  "editor.fit": fit,
  "editor.delete": onSelection(remove),
  "editor.nudgeLeft": onSelection(nudge(-1, 0)),
  "editor.nudgeRight": onSelection(nudge(1, 0)),
  "editor.nudgeUp": onSelection(nudge(0, -1)),
  "editor.nudgeDown": onSelection(nudge(0, 1)),
  "editor.deselect": deselect,
  ...Object.fromEntries(
    TOOLS.map(({ tool, hotkey }): [HotkeyId, Action] => [
      hotkey,
      (ctx) => (tool === "image" ? ctx.placeImage() : ctx.editor.setTool(tool)),
    ]),
  ),
  ...Object.fromEntries(Object.entries(MAP_ACTIONS).map(([id, action]) => [id, onMap(action)])),
};

/** Editor keyboard shortcuts, active while the editor is mounted. */
export function useEditorShortcuts(
  store: ProjectStoreHook,
  componentId: string,
  placeImage: () => void,
  edit: (recipe: Recipe) => void,
  partName: string,
) {
  // useHotkeys calls the handlers of the latest render, so they see the latest arguments.
  const context = (): ShortcutContext => ({
    editor: useEditor.getState(),
    project: store.getState(),
    componentId,
    placeImage,
    edit,
    store: store.getState(),
    partName,
  });
  const handlers = Object.fromEntries(
    Object.entries(ACTIONS).map(([id, action]) => [id, (e: KeyboardEvent) => action(context(), e)]),
  ) as HotkeyHandlers;
  useHotkeys(handlers, { inTextFields: "none" });
}
