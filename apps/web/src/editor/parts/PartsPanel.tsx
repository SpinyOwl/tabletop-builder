import { useStore } from "zustand";
import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Puzzle,
  RotateCw,
  MoveHorizontal,
  Square,
  Ungroup,
} from "lucide-react";
import type { Component } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useHotkeyHint } from "../../keymap/useHotkeyLabel";
import { useProjectStore } from "../../state/context";
import { Icon } from "../../ui/Icon";
import { useStoredFlag } from "../../workbench/useStoredFlag";
import { getComponent } from "../commands";
import { useEditor } from "../editorStore";
import { jointKind, makePartFromSelection } from "./partActions";

const KIND_ICONS = { rotate: RotateCw, slide: MoveHorizontal, none: Square } as const;

/** Base + parts of the component under the layers; a click selects a part's layers. */
export function PartsPanel({ componentId }: { componentId: string }) {
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const component = getComponent(project, componentId)!;
  const [open, setOpen] = useStoredFlag("parts.open", true);
  const { t } = useI18n();
  const { selection, side } = useEditor();
  const canMake = side === "face" && selection.length > 0;
  const makeHint = useHotkeyHint(t("parts.makeHint"), "editor.makePart");
  const showHidden = useEditor((s) => s.showHiddenParts);
  const exploded = useEditor((s) => s.exploded);
  // Without parts the panel folds to its header and leaves the room to the layers.
  const empty = !component.parts.length;
  const expanded = open && !empty;

  const make = () => {
    let ids = selection;
    store.getState().update((d) => {
      ids = makePartFromSelection(d, componentId, selection, t("parts.newName"));
    });
    useEditor.getState().select(ids);
  };

  return (
    <div className="parts-panel">
      <div className="layers-head">
        <h2 className="label">
          <button
            type="button"
            className="layers-toggle"
            aria-expanded={expanded}
            disabled={empty}
            title={empty ? t("parts.none") : undefined}
            onClick={() => setOpen(!open)}
          >
            <Icon of={expanded ? ChevronDown : ChevronRight} size={14} />
            {t("parts.title")}
            {empty && <span className="layers-count">0</span>}
          </button>
        </h2>
        <button
          type="button"
          className="icon-btn"
          title={t("parts.exploded")}
          aria-pressed={exploded}
          disabled={empty}
          onClick={() => useEditor.getState().setExploded(!exploded)}
        >
          <Icon of={Ungroup} size={14} />
        </button>
        <button
          type="button"
          className="icon-btn"
          title={t("parts.showHidden")}
          aria-pressed={showHidden}
          onClick={() => useEditor.getState().setShowHiddenParts(!showHidden)}
        >
          <Icon of={showHidden ? Eye : EyeOff} size={14} />
        </button>
        <button
          type="button"
          className="icon-btn"
          title={makeHint}
          disabled={!canMake}
          onClick={make}
        >
          <Icon of={Puzzle} size={14} />
        </button>
      </div>
      {expanded && <PartRows component={component} />}
    </div>
  );
}

function PartRows({ component }: { component: Component }) {
  const { t } = useI18n();
  const { selection, select, setSide } = useEditor();
  const pick = (ids: string[]) => {
    setSide("face");
    select(ids);
  };
  return (
    <ul className="layers-list" aria-label={t("parts.title")}>
      <li className="layer" title={t("parts.baseHint")}>
        <span className="layer-icon" aria-hidden>
          <Icon of={Square} size={14} />
        </span>
        <span className="layer-name">{t("parts.base")}</span>
      </li>
      {component.parts.map((part) => {
        const kind = jointKind(component, part.id);
        const selected = part.nodes.length > 0 && part.nodes.every((id) => selection.includes(id));
        return (
          <li
            key={part.id}
            className="layer part-row"
            aria-selected={selected}
            style={{ paddingLeft: 22 }}
            onClick={() => pick(part.nodes)}
          >
            <span className="layer-icon" aria-hidden>
              <Icon of={KIND_ICONS[kind]} size={14} />
            </span>
            <span className="layer-name">{part.name}</span>
            <span className="layer-bound">{t(`joint.${kind}`)}</span>
          </li>
        );
      })}
    </ul>
  );
}
