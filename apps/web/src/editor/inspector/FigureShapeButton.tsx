import { isFigure, type Node, type Template } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useProjectStore } from "../../state/context";
import { shapeFromFigure } from "../shape/shapeSources";
import { useShapeEditor } from "../shape/shapeStore";

/** Makes the one selected figure's outline the template's shape and opens the Shape mode. */
export function FigureShapeButton({ template, node }: { template: Template; node: Node }) {
  const { t } = useI18n();
  const store = useProjectStore();
  if (!isFigure(node)) return null;
  const make = () => {
    if (shapeFromFigure(store.getState().update, template, node))
      useShapeEditor.getState().setActive(true);
  };
  return (
    <div className="pad">
      <button type="button" className="btn" title={t("shape.fromFigureHint")} onClick={make}>
        {t("shape.fromFigure")}
      </button>
    </div>
  );
}
