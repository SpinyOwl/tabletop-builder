import { createNode, type Node } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";

const AT = { x: 5, y: 5, rotate: 0, scaleX: 1, scaleY: 1 };

/** Ready-made special nodes offered in the Insert menu. */
const INSERTABLE: {
  label: "node.gear" | "node.grid" | "node.repeat";
  icon: string;
  make(): Node;
}[] = [
  {
    label: "node.gear",
    icon: "⚙",
    make: () =>
      createNode({
        type: "gear",
        name: "Gear",
        teeth: 12,
        outerR: 15,
        innerR: 12,
        style: { fill: "#93b2e2", stroke: "#34588c" },
        transform: AT,
      }),
  },
  {
    label: "node.grid",
    icon: "#",
    make: () =>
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
  },
  {
    label: "node.repeat",
    icon: "⁂",
    make: () =>
      createNode({
        type: "repeat",
        name: "Pips",
        count: 3,
        spacing: 1,
        child: createNode({ type: "ellipse", name: "Pip", w: 4, h: 4, style: { fill: "#c0392b" } }),
        transform: AT,
      }),
  },
];

export function InsertMenu({ onInsert }: { onInsert(nodes: Node[]): void }) {
  const { t } = useI18n();
  return (
    <details className="insert">
      <summary>+ {t("editor.insert")}</summary>
      <div className="insert-list">
        {INSERTABLE.map((item) => (
          <button
            key={item.label}
            type="button"
            className="btn small"
            onClick={() => onInsert([item.make()])}
          >
            {item.icon} {t(item.label)}
          </button>
        ))}
      </div>
    </details>
  );
}
