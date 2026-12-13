import type { Template } from "@ttb/core";
import type { HotkeyId } from "../keymap/catalog";
import { useHotkeys, type HotkeyHandlers } from "../keymap/useHotkeys";
import type { ProjectStoreHook } from "../state/projectStore";
import {
  deleteNodes,
  duplicateNodes,
  getTemplate,
  groupNodes,
  moveNodes,
  sideRoot,
} from "./commands";
import { useEditor, type EditorState } from "./editorStore";
import { insertionParent } from "./plies/plyFrames";
import { usePlyEditor } from "./plies/plyStore";
import { PLY_ACTIONS } from "./plies/plyShortcuts";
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
  templateId: string;
  placeImage(): void;
  /** Applies a change: to the template, or to a variant's or card's differences. */
  edit(recipe: Recipe): void;
  /** The project store itself: part edits always go to the template. */
  store: ReturnType<ProjectStoreHook["getState"]>;
  /** Name of a new part in the UI language. */
  partName: string;
  /** Name of a new layer in the UI language. */
  plyName: string;
  /** Name of the layer that takes the elements of an unlayered template. */
  basePlyName: string;
}

/** Returns false to let the key press go on (e.g. arrows with nothing selected). */
type Action = (ctx: ShortcutContext, e: KeyboardEvent) => unknown;

const NUDGE_BIG_MM = 5;

function editTemplate(ctx: ShortcutContext, fn: (c: Template) => void) {
  ctx.edit((d) => fn(getTemplate(d, ctx.templateId)!));
}

function current(ctx: ShortcutContext): Template {
  return getTemplate(ctx.project.project!, ctx.templateId)!;
}

/** Runs `action` only while something is selected. */
const onSelection =
  (action: Action): Action =>
  (ctx, e) =>
    ctx.editor.selection.length ? action(ctx, e) : false;

const duplicate: Action = (ctx) => {
  const { side, selection, select } = ctx.editor;
  let created: string[] = [];
  editTemplate(ctx, (c) => (created = duplicateNodes(c, side, selection)));
  select(created);
};

const group: Action = (ctx) => {
  const { side, selection, select } = ctx.editor;
  let id: string | undefined;
  editTemplate(ctx, (c) => (id = groupNodes(c, side, selection)));
  if (id) select([id]);
};

const makePart: Action = (ctx) => {
  const { side, selection, select } = ctx.editor;
  if (side !== "face" || !selection.length) return;
  let ids = selection;
  ctx.store.update((d) => {
    ids = makePartFromSelection(d, ctx.templateId, selection, ctx.partName);
  });
  select(ids);
};

/** Selects every unlocked element of the side; on a layered face, of the active layer. */
const selectAll: Action = (ctx) => {
  const template = current(ctx);
  const { side } = ctx.editor;
  const root = sideRoot(template, side);
  const parent = root && insertionParent(template, side, root, usePlyEditor.getState().active);
  ctx.editor.select(parent?.children.filter((n) => !n.locked).map((n) => n.id) ?? []);
};

const fit: Action = (ctx) => {
  const size = viewportSize();
  if (size) fitView(current(ctx), ctx.editor.sideView, size, ctx.editor.setView);
};

const remove: Action = (ctx) => {
  const { side, selection, select } = ctx.editor;
  editTemplate(ctx, (c) => deleteNodes(c, side, selection));
  select([]);
};

const nudge =
  (ux: number, uy: number): Action =>
  (ctx, e) => {
    const { side, selection, snap } = ctx.editor;
    const step = e.shiftKey ? NUDGE_BIG_MM : snap || 0.5;
    editTemplate(ctx, (c) => moveNodes(c, side, selection, ux * step, uy * step));
  };

/** Esc also reaches dialogs and menus above the canvas. */
const deselect: Action = (ctx) => {
  ctx.editor.select([]);
  ctx.editor.setTool("select");
  return false;
};

/** Map keys work while the brush or the cell eraser is active on a template with a grid. */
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
  ...Object.fromEntries(
    Object.entries(PLY_ACTIONS).map(([id, action]) => [
      id,
      (ctx: ShortcutContext) =>
        action({
          templateId: ctx.templateId,
          selection: ctx.editor.selection,
          side: ctx.editor.side,
          edit: ctx.edit,
          newName: ctx.plyName,
          baseName: ctx.basePlyName,
        }),
    ]),
  ),
};

/** Editor keyboard shortcuts, active while the editor is mounted. */
export function useEditorShortcuts(
  store: ProjectStoreHook,
  templateId: string,
  placeImage: () => void,
  edit: (recipe: Recipe) => void,
  names: { part: string; ply: string; basePly: string },
) {
  // useHotkeys calls the handlers of the latest render, so they see the latest arguments.
  const context = (): ShortcutContext => ({
    editor: useEditor.getState(),
    project: store.getState(),
    templateId,
    placeImage,
    edit,
    store: store.getState(),
    partName: names.part,
    plyName: names.ply,
    basePlyName: names.basePly,
  });
  const handlers = Object.fromEntries(
    Object.entries(ACTIONS).map(([id, action]) => [id, (e: KeyboardEvent) => action(context(), e)]),
  ) as HotkeyHandlers;
  useHotkeys(handlers, { inTextFields: "none" });
}
