import { useState, type ReactNode } from "react";
import type { Project, Template } from "@ttb/core";
import type { RenderContext } from "@ttb/render-svg";
import { useI18n } from "../../i18n/useI18n";
import { Slot } from "../../workbench/slots";
import { ToolbarOverflow } from "../../ui/ToolbarOverflow";
import { StatusBar } from "../StatusBar";
import { editableShape } from "./editableShape";
import { ShapeBooleans } from "./ShapeBooleans";
import { ShapeCanvas } from "./ShapeCanvas";
import { ShapeProperties } from "./ShapeProperties";
import { ShapeStructure } from "./ShapeStructure";
import { ShapeToolBar, UnderlayToggle } from "./ShapeToolBar";
import { useShapeShortcuts } from "./shapeShortcuts";

interface Props {
  template: Template;
  renderCtx: RenderContext;
  /** The Face / Back / Both / Shape switch, shared with the content view. */
  sideSwitch: ReactNode;
  maps: Pick<Project, "terrains" | "tables">;
}

/**
 * The template tab in Shape mode: its own tools on the canvas, the outline's
 * outlines and points in the Structure section and their properties on the right.
 */
export function ShapeMode({ template, renderCtx, sideSwitch, maps }: Props) {
  const { t } = useI18n();
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const shape = editableShape(template);
  useShapeShortcuts(template);
  return (
    <div className="editor shape-mode">
      <ShapeStructure shape={shape} />
      <section className="stage">
        <div className="etool">
          <ShapeToolBar />
          <ShapeBooleans template={template} />
          <ToolbarOverflow align="end">
            <UnderlayToggle />
            {sideSwitch}
          </ToolbarOverflow>
        </div>
        <div className="stage-body">
          <ShapeCanvas template={template} renderCtx={renderCtx} onCursor={setCursor} />
          <p className="mat-legend">{t("shape.legend")}</p>
        </div>
      </section>
      <Slot name="properties">
        <ShapeProperties template={template} shape={shape} />
      </Slot>
      <Slot name="status">
        <StatusBar template={template} cursor={cursor} maps={maps} />
      </Slot>
    </div>
  );
}
