import { moveToNewPly, moveToPly, plyOf, plyStack, type Project } from "@ttb/core";
import type { HotkeyId } from "../../keymap/catalog";
import { getTemplate } from "../commands";
import { usePlyEditor } from "./plyStore";

/** What a layer shortcut needs from the editor. */
export interface PlyKeyContext {
  templateId: string;
  selection: string[];
  side: "face" | "back";
  /** Applies a change to the template (or a variant's / card's differences). */
  edit(recipe: (draft: Project) => void): void;
  /** Name of a new layer in the UI language. */
  newName: string;
  /** Name of the layer that takes the elements of an unlayered template, in the UI language. */
  baseName: string;
}

type PlyAction = (ctx: PlyKeyContext) => unknown;

/** Moves the selection onto the next layer up (+1) or down (−1); false when there is none. */
const toNeighbour =
  (delta: 1 | -1): PlyAction =>
  (ctx) => {
    if (ctx.side !== "face" || !ctx.selection.length) return false;
    let target: string | undefined;
    ctx.edit((d) => {
      const c = getTemplate(d, ctx.templateId)!;
      const stack = plyStack(c);
      const from = stack.findIndex((l) => l.ply.id === plyOf(c, ctx.selection[0]!)?.id);
      target = from < 0 ? undefined : stack[from + delta]?.ply.id;
      if (target) moveToPly(c, ctx.selection, target);
    });
    if (target) usePlyEditor.getState().setActive(target);
    return Boolean(target);
  };

const toNew: PlyAction = (ctx) => {
  if (ctx.side !== "face" || !ctx.selection.length) return false;
  let target = "";
  ctx.edit((d) => {
    const template = getTemplate(d, ctx.templateId)!;
    target = moveToNewPly(template, ctx.selection, { name: ctx.newName }, ctx.baseName);
  });
  usePlyEditor.getState().setActive(target);
};

export const PLY_ACTIONS: Partial<Record<HotkeyId, PlyAction>> = {
  "editor.toPlyAbove": toNeighbour(1),
  "editor.toPlyBelow": toNeighbour(-1),
  "editor.toNewPly": toNew,
};
