import { useRef, useState } from "react";
import {
  createNode,
  dialPreset,
  localizeNodes,
  parseRichText,
  sliderPreset,
  windowPreset,
  type Component,
  type MechanicsPreset,
  type Node,
  type RigOptions,
} from "@ttb/core";
import {
  ChevronDown,
  CircleDot,
  Plus,
  RectangleHorizontal,
  SlidersHorizontal,
  Spline,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
import { useEditor } from "./editorStore";
import { NODE_ICONS } from "./nodeIcons";

const AT = { x: 5, y: 5, rotate: 0, scaleX: 1, scaleY: 1 };

/** Ready-made special nodes offered in the Insert menu. */
const INSERTABLE: {
  label: "node.gear" | "node.grid" | "node.track" | "node.repeat" | "node.textOnArc" | "node.html";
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
    label: "node.track",
    icon: NODE_ICONS.track,
    make: () => [
      createNode({ type: "track", name: "Track", w: 60, h: 60, size: 10, transform: AT }),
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
  {
    label: "node.html",
    icon: NODE_ICONS.html,
    // The inspector picks the markup that fills it.
    make: () => [createNode({ type: "html", name: "HTML", w: 40, h: 25, transform: AT })],
  },
];

/** Moving-part presets: layers plus a rig that makes the part and its joint (face only). */
const MECHANICS: {
  label: "insert.dial" | "insert.slider" | "insert.window";
  icon: LucideIcon;
  make(): MechanicsPreset;
}[] = [
  { label: "insert.dial", icon: CircleDot, make: () => dialPreset(AT) },
  { label: "insert.slider", icon: SlidersHorizontal, make: () => sliderPreset(AT) },
  { label: "insert.window", icon: RectangleHorizontal, make: () => windowPreset(AT) },
];

/** Rigs inserted layers on the component; the caller supplies where they went. */
export type Rig = (component: Component, options: Omit<RigOptions, "name">) => void;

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

interface InsertMenuProps {
  onInsert(nodes: Node[], rig?: Rig): void;
  /** A bare "+" icon instead of the labelled button, e.g. in a panel header. */
  compact?: boolean;
}

/** Pop-up list of ready-made nodes; closes after a pick, on Escape or a click outside. */
export function InsertMenu({ onInsert, compact = false }: InsertMenuProps) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);
  useDismiss(root, open, close);
  const label = t("editor.insert");
  const onFace = useEditor((s) => s.side === "face");
  const pick = (nodes: Node[], rig?: Rig) => {
    onInsert(localizeNodes(nodes, locale), rig);
    close();
  };
  return (
    <div ref={root} className={compact ? "insert compact" : "insert"}>
      <button
        type="button"
        className={compact ? "icon-btn" : "btn small"}
        title={label}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon of={Plus} size={14} />
        {!compact && (
          <span className="tb-label">
            {label}
            <Icon of={ChevronDown} size={12} />
          </span>
        )}
      </button>
      {open && (
        <div className="insert-list" role="menu" aria-label={label}>
          {INSERTABLE.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className="btn small"
              onClick={() => pick(item.make())}
            >
              <Icon of={item.icon} /> {t(item.label)}
            </button>
          ))}
          {onFace &&
            MECHANICS.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                className="btn small"
                onClick={() => {
                  const preset = item.make();
                  pick(preset.nodes, (c, o) => preset.rig(c, { ...o, name: t(item.label) }));
                }}
              >
                <Icon of={item.icon} /> {t(item.label)}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
