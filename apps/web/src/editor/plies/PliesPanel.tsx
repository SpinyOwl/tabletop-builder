import { useEffect, useState } from "react";
import { useStore } from "zustand";
import {
  ArrowDown,
  ArrowUp,
  Box,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Layers2,
  Plus,
  ScanEye,
  Trash2,
} from "lucide-react";
import {
  addPly,
  backPly,
  movePly,
  plyOf,
  plyStack,
  removePly,
  type Ply,
  type Template,
} from "@ttb/core";
import type { RenderContext } from "@ttb/render-svg";
import { useI18n } from "../../i18n/useI18n";
import { Ply3DDialog } from "../../plies3d/Ply3DDialog";
import { useProjectStore } from "../../state/context";
import { Icon } from "../../ui/Icon";
import { useStoredFlag } from "../../workbench/useStoredFlag";
import { getTemplate } from "../commands";
import { useEditor } from "../editorStore";
import type { EditTarget } from "../preview/editTarget";
import { activePlyOf } from "./plyFrames";
import { usePlyEditor } from "./plyStore";

interface Props {
  templateId: string;
  /** What to list instead of the stored template (a variant over its base, one card). */
  shown?: Template | undefined;
  edits?: EditTarget | undefined;
  /** Drawing context for the 3D view (the previewed card's data). */
  renderCtx: RenderContext;
}

/** Keeps the active layer on the layer of what was just selected (e.g. on the canvas). */
function useFollowSelection(template: Template) {
  const selection = useEditor((s) => s.selection);
  const side = useEditor((s) => s.side);
  useEffect(() => {
    const first = selection[0];
    if (side !== "face" || !first) return;
    const ply = plyOf(template, first);
    if (ply && ply.id !== usePlyEditor.getState().active) usePlyEditor.getState().setActive(ply.id);
  }, [selection, side, template]);
}

/** Physical layers of the template, top of the list = top of the stack. */
export function PliesPanel({ templateId, shown, edits, renderCtx }: Props) {
  const store = useProjectStore();
  const project = useStore(store, (s) => s.project)!;
  const template = shown ?? getTemplate(project, templateId)!;
  const [open, setOpen] = useStoredFlag("plies.open", true);
  const { t } = useI18n();
  const { active: chosen, solo, setActive, setSolo } = usePlyEditor();
  const active = activePlyOf(template, chosen);
  const stack = plyStack(template);
  const apply = edits?.update ?? store.getState().update;
  const [viewing3d, setViewing3d] = useState(false);
  useFollowSelection(template);

  const edit = (fn: (c: Template) => void) => apply((d) => fn(getTemplate(d, templateId)!));
  const add = () => {
    let id = "";
    edit((c) => {
      id = addPly(c, { name: t("plies.newName"), next: active, side: "above" }, t("plies.base"));
    });
    setActive(id);
    useEditor.getState().select([]);
  };
  const move = (delta: number) => active && edit((c) => void movePly(c, active, delta));
  const remove = () => {
    if (!active) return;
    edit((c) => removePly(c, active));
    setActive(null);
  };
  const at = stack.findIndex((l) => l.ply.id === active);

  return (
    <div className="plies-panel" data-tour="plies">
      <div className="layers-head">
        <h2 className="label">
          <button
            type="button"
            className="layers-toggle"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <Icon of={open ? ChevronDown : ChevronRight} size={14} />
            {t("plies.title")}
            <span className="layers-count">{Math.max(stack.length, 1)}</span>
          </button>
        </h2>
        <button type="button" className="icon-btn" title={t("plies.add")} onClick={add}>
          <Icon of={Plus} size={14} />
        </button>
        <button
          type="button"
          className="icon-btn"
          title={t("plies.up")}
          disabled={at < 0 || at === stack.length - 1}
          onClick={() => move(1)}
        >
          <Icon of={ArrowUp} size={14} />
        </button>
        <button
          type="button"
          className="icon-btn"
          title={t("plies.down")}
          disabled={at <= 0}
          onClick={() => move(-1)}
        >
          <Icon of={ArrowDown} size={14} />
        </button>
        <button
          type="button"
          className="icon-btn"
          title={t("plies.solo")}
          aria-pressed={solo}
          disabled={!stack.length}
          onClick={() => setSolo(!solo)}
        >
          <Icon of={ScanEye} size={14} />
        </button>
        <button
          type="button"
          className="icon-btn"
          title={t("plies.open3d")}
          onClick={() => setViewing3d(true)}
        >
          <Icon of={Box} size={14} />
        </button>
        <button
          type="button"
          className="icon-btn"
          title={t("plies.remove")}
          disabled={stack.length < 2}
          onClick={remove}
        >
          <Icon of={Trash2} size={14} />
        </button>
      </div>
      {open && <PlyRows template={template} active={active} />}
      {viewing3d && (
        <Ply3DDialog template={template} ctx={renderCtx} onClose={() => setViewing3d(false)} />
      )}
    </div>
  );
}

function PlyRows({ template, active }: { template: Template; active: string | undefined }) {
  const { t } = useI18n();
  const stack = plyStack(template);
  const back = backPly(template)?.id;
  if (!stack.length) {
    return (
      <ul className="layers-list" aria-label={t("plies.title")}>
        <li className="layer" aria-selected title={t("plies.implicitHint")}>
          <span className="layer-icon" aria-hidden>
            <Icon of={Layers2} size={14} />
          </span>
          <span className="layer-name">{t("plies.base")}</span>
        </li>
      </ul>
    );
  }
  return (
    <ul className="layers-list" aria-label={t("plies.title")}>
      {[...stack].reverse().map(({ ply }) => (
        <PlyRow key={ply.id} ply={ply} isActive={ply.id === active} hasBack={ply.id === back} />
      ))}
    </ul>
  );
}

function PlyRow({ ply, isActive, hasBack }: { ply: Ply; isActive: boolean; hasBack: boolean }) {
  const { t, locale } = useI18n();
  const { hidden, setActive, toggleHidden } = usePlyEditor();
  const isHidden = hidden.includes(ply.id);
  const pick = () => {
    setActive(ply.id);
    useEditor.getState().setSide("face");
    useEditor.getState().select([]);
  };
  return (
    <li
      className={`layer ply-row${isHidden ? " hidden" : ""}`}
      aria-selected={isActive}
      onClick={pick}
    >
      <span className="layer-icon" aria-hidden>
        <Icon of={Layers2} size={14} />
      </span>
      <span className="layer-name">{ply.name}</span>
      {hasBack && <span className="layer-bound">{t("plies.back")}</span>}
      <span className="ply-meta">
        {t(`plies.material.${ply.material}`)} ·{" "}
        {t("plies.mm", { n: ply.thickness.toLocaleString(locale) })}
      </span>
      <span className="layer-acts">
        <button
          type="button"
          className={`icon-btn${isHidden ? " on" : ""}`}
          title={isHidden ? t("editor.show") : t("editor.hide")}
          aria-pressed={isHidden}
          onClick={(e) => {
            e.stopPropagation();
            toggleHidden(ply.id);
          }}
        >
          <Icon of={isHidden ? EyeOff : Eye} size={14} />
        </button>
      </span>
    </li>
  );
}
