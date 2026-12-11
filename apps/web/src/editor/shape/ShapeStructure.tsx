import { Diamond, CircleDot, Spline } from "lucide-react";
import type { CustomShape } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { StructureList, type StructureItem } from "../../workbench/structure/StructureList";
import { samePoint, useShapeEditor } from "./shapeStore";

const mm = (v: number) => String(Math.round(v * 100) / 100);

/** «Shape elements»: each outline and its points; a click picks the point. */
export function ShapeStructure({ shape }: { shape: CustomShape }) {
  const { t } = useI18n();
  const { selection, select } = useShapeEditor();
  const items: StructureItem[] = shape.contours.flatMap((contour, c) => [
    {
      key: `c${c}`,
      label: t("shape.contour", { n: c + 1 }),
      hint: t("shape.pointsCount", { n: contour.points.length }),
      icon: Spline,
      onPick: () => select(contour.points.map((_, index) => ({ contour: c, index }))),
    },
    ...contour.points.map((p, i) => {
      const at = { contour: c, index: i };
      return {
        key: `c${c}p${i}`,
        label: t("shape.point", { n: i + 1 }),
        hint: `${mm(p.x)}; ${mm(p.y)}`,
        icon: p.type === "corner" ? Diamond : CircleDot,
        depth: 1,
        selected: selection.some((r) => samePoint(r, at)),
        onPick: () => select([at]),
      };
    }),
  ]);
  return <StructureList title={t("shape.elements")} items={items} empty={t("shape.empty")} />;
}
