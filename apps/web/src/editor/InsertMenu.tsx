import { createNode, parseRichText, type Node } from "@ttb/core";
import { ChevronDown, Plus, Spline, type LucideIcon } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { NODE_ICONS } from "./nodeIcons";

const AT = { x: 5, y: 5, rotate: 0, scaleX: 1, scaleY: 1 };

/** Ready-made special nodes offered in the Insert menu. */
const INSERTABLE: {
  label: "node.gear" | "node.grid" | "node.repeat" | "node.textOnArc";
  icon: LucideIcon;
  make(): Node[];
}[] = [
  {
    label: "node.gear",
    icon: NODE_ICONS.gear,
    make: () => [
      createNode({
        type: "gear",
        name: "Gear",
        teeth: 12,
        outerR: 15,
        innerR: 12,
        style: { fill: "#93b2e2", stroke: "#34588c" },
        transform: AT,
      }),
    ],
  },
  {
    label: "node.grid",
    icon: NODE_ICONS.grid,
    make: () => [
      createNode({
        type: "grid",
        name: "Grid",
        kind: "hex",
        cols: 4,
        rows: 4,
        cell: 10,
        style: { stroke: "#34588c" },
        transform: AT,
      }),
    ],
  },
  {
    label: "node.repeat",
    icon: NODE_ICONS.repeat,
    make: () => [
      createNode({
        type: "repeat",
        name: "Pips",
        count: 3,
        spacing: 1,
        child: createNode({ type: "ellipse", name: "Pip", w: 4, h: 4, style: { fill: "#c0392b" } }),
        transform: AT,
      }),
    ],
  },
  {
    label: "node.textOnArc",
    icon: Spline,
    make: textOnArc,
  },
];

const ARC_WIDTH = 50;

/** A guide-only arc with a text node laid along it. */
function textOnArc(): Node[] {
  const w = ARC_WIDTH;
  const arc = createNode({
    type: "path",
    name: "Arc",
    d: `M0 ${w / 4} Q ${w / 2} ${-w / 4} ${w} ${w / 4}`,
    style: { stroke: "#93b2e2", strokeWidth: 0.3 },
    export: { print: false, digital: false, guide: true, lowInk: false },
    transform: AT,
  });
  const label = createNode({
    type: "text",
    name: "Text on arc",
    box: { w, h: 6, fit: "none" },
    content: parseRichText("Text on arc"),
    onPath: arc.id,
    textStyle: {
      font: "Noto Sans",
      size: 4,
      weight: 700,
      fill: "#1b1b1f",
      align: "center",
      valign: "top",
      lineHeight: 1.2,
      letterSpacing: 0.2,
    },
  });
  return [arc, label];
}

export function InsertMenu({ onInsert }: { onInsert(nodes: Node[]): void }) {
  const { t } = useI18n();
  return (
    <details className="insert">
      <summary className="btn small">
        <Icon of={Plus} size={14} />
        {t("editor.insert")}
        <Icon of={ChevronDown} size={12} />
      </summary>
      <div className="insert-list">
        {INSERTABLE.map((item) => (
          <button
            key={item.label}
            type="button"
            className="btn small"
            onClick={() => onInsert(item.make())}
          >
            <Icon of={item.icon} /> {t(item.label)}
          </button>
        ))}
      </div>
    </details>
  );
}
