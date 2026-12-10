import { useEffect, useRef } from "react";
import type { Component } from "@ttb/core";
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

type Action = (ctx: ShortcutContext, e: KeyboardEvent) => void;

const NUDGE_BIG_MM = 5;

function editComponent(ctx: ShortcutContext, fn: (c: Component) => void) {
  ctx.edit((d) => fn(getComponent(d, ctx.componentId)!));
}

function current(ctx: ShortcutContext): Component {
  return getComponent(ctx.project.project!, ctx.componentId)!;
}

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

/** Ctrl/Cmd + key. */
const MOD_ACTIONS: Record<string, Action> = {
  z: (ctx, e) => (e.shiftKey ? ctx.project.redo() : ctx.project.undo()),
  y: (ctx) => ctx.project.redo(),
  d: duplicate,
  g: group,
  a: selectAll,
  "0": fit,
};

/** Ctrl/Cmd + Shift + key (Ctrl+P stays the app's Export). */
const MOD_SHIFT_ACTIONS: Record<string, Action> = {
  p: makePart,
};

const remove: Action = (ctx) => {
  const { side, selection, select } = ctx.editor;
  editComponent(ctx, (c) => deleteNodes(c, side, selection));
  select([]);
};

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const nudge: Action = (ctx, e) => {
  const { side, selection, snap } = ctx.editor;
  const [ux, uy] = ARROWS[e.key]!;
  const step = e.shiftKey ? NUDGE_BIG_MM : snap || 0.5;
  editComponent(ctx, (c) => moveNodes(c, side, selection, ux * step, uy * step));
};

/** Keys that act on the current selection; ignored when nothing is selected. */
const SELECTION_ACTIONS: Record<string, Action> = {
  Delete: remove,
  Backspace: remove,
  ...Object.fromEntries(Object.keys(ARROWS).map((k) => [k, nudge])),
};

const PLAIN_ACTIONS: Record<string, Action> = {
  Escape: (ctx) => {
    ctx.editor.select([]);
    ctx.editor.setTool("select");
  },
  ...Object.fromEntries(
    TOOLS.map(({ tool, key }): [string, Action] => [
      key,
      (ctx) => (tool === "image" ? ctx.placeImage() : ctx.editor.setTool(tool)),
    ]),
  ),
};

function findAction(ctx: ShortcutContext, e: KeyboardEvent): Action | undefined {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() in MOD_SHIFT_ACTIONS) {
    return MOD_SHIFT_ACTIONS[e.key.toLowerCase()];
  }
  if (e.ctrlKey || e.metaKey) return MOD_ACTIONS[e.key.toLowerCase()];
  if (e.altKey) return undefined;
  if (e.key in SELECTION_ACTIONS) {
    return ctx.editor.selection.length ? SELECTION_ACTIONS[e.key] : undefined;
  }
  return PLAIN_ACTIONS[e.key] ?? PLAIN_ACTIONS[e.key.toLowerCase()];
}

function isEditingText(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement && !!target.closest("input, textarea, select, [contenteditable]")
  );
}

/** Editor keyboard shortcuts, active while the editor is mounted. */
export function useEditorShortcuts(
  store: ProjectStoreHook,
  componentId: string,
  placeImage: () => void,
  edit: (recipe: Recipe) => void,
  partName: string,
) {
  const placeImageRef = useRef(placeImage);
  const partNameRef = useRef(partName);
  const editRef = useRef(edit);
  useEffect(() => {
    placeImageRef.current = placeImage;
    editRef.current = edit;
    partNameRef.current = partName;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isEditingText(e.target)) return;
      const ctx: ShortcutContext = {
        editor: useEditor.getState(),
        project: store.getState(),
        componentId,
        placeImage: () => placeImageRef.current(),
        edit: (recipe) => editRef.current(recipe),
        store: store.getState(),
        partName: partNameRef.current,
      };
      const action = findAction(ctx, e);
      if (!action) return;
      if (e.key !== "Escape") e.preventDefault();
      action(ctx, e);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [store, componentId]);
}
