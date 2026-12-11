import { useProjectStore } from "../../state/context";
import { useHotkeys } from "../../keymap/useHotkeys";
import { editableShape } from "./editableShape";
import { useShapeEditor } from "./shapeStore";
import type { Template } from "@ttb/core";

/** Keys of the Shape mode: undo/redo, select all points, Esc drops the selection, then leaves. */
export function useShapeShortcuts(template: Template) {
  const store = useProjectStore();
  useHotkeys(
    {
      "app.undo": () => store.getState().undo(),
      "app.redo": () => store.getState().redo(),
      "editor.selectAll": () => {
        const refs = editableShape(template).contours.flatMap((c, contour) =>
          c.points.map((_, index) => ({ contour, index })),
        );
        useShapeEditor.getState().select(refs);
      },
      "editor.deselect": () => {
        const { selection, select, setActive } = useShapeEditor.getState();
        if (selection.length > 0) select([]);
        else setActive(false);
        return false;
      },
    },
    { inTextFields: "none" },
  );
}
