import { deletePoints, fitTemplateToShape, type Template } from "@ttb/core";
import { useProjectStore } from "../../state/context";
import type { HotkeyHandlers } from "../../keymap/useHotkeys";
import { useHotkeys } from "../../keymap/useHotkeys";
import { getTemplate } from "../commands";
import { draftShape, editableShape } from "./editableShape";
import { SHAPE_TOOLS } from "./toolList";
import { useShapeEditor } from "./shapeStore";

/** One shortcut per tool of the mode's tool bar. */
function toolHandlers(): HotkeyHandlers {
  return Object.fromEntries(
    SHAPE_TOOLS.map((x) => [x.hotkey, () => useShapeEditor.getState().setTool(x.tool)]),
  );
}

/**
 * Keys of the Shape mode: tools, undo/redo, select all, Delete removes points,
 * Esc ends the pen's contour, then drops the selection, then leaves the mode.
 */
export function useShapeShortcuts(template: Template) {
  const store = useProjectStore();
  const editor = useShapeEditor;
  useHotkeys(
    {
      ...toolHandlers(),
      "app.undo": () => {
        store.getState().undo();
        editor.getState().forgetPoints();
      },
      "app.redo": () => {
        store.getState().redo();
        editor.getState().forgetPoints();
      },
      "editor.selectAll": () => {
        const refs = editableShape(template).contours.flatMap((c, contour) =>
          c.points.map((_, index) => ({ contour, index })),
        );
        editor.getState().select(refs);
      },
      "editor.delete": () => {
        const { selection, forgetPoints } = editor.getState();
        if (selection.length === 0) return false;
        store.getState().update((d) => {
          if (deletePoints(draftShape(d, template.id), selection))
            fitTemplateToShape(getTemplate(d, template.id)!);
        });
        forgetPoints();
      },
      "editor.deselect": () => {
        const { pen, selection, select, setPen, setActive } = editor.getState();
        if (pen) setPen(null);
        else if (selection.length > 0) select([]);
        else setActive(false);
        return false;
      },
    },
    { inTextFields: "none" },
  );
}
