import type { Component } from "@ttb/core";
import { Grid3x3, Minus, Plus, Ruler } from "lucide-react";
import { MenuButton } from "../app/MenuButton";
import { BoardPrintHint } from "./BoardPrintHint";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useEditor } from "./editorStore";
import { formatMm, formatSizeMm } from "./units";
import { fitView, viewportSize, zoomAtCentre } from "./view";

const SNAP_STEPS = ["0", "0.1", "0.5", "1", "2", "5"] as const;
const ZOOM_STEP = 1.25;
/** Screen pixels per mm at 100% (96 dpi). */
const PX_PER_MM = 3.78;

interface Props {
  component: Component;
  cursor: { x: number; y: number } | null;
}

function ZoomControls({ component }: { component: Component }) {
  const { t } = useI18n();
  const zoom = useEditor((s) => s.zoom);
  const zoomBy = (f: number) => zoomAtCentre(f, useEditor.getState(), useEditor.getState().setView);
  const fit = () => {
    const size = viewportSize();
    const { sideView, setView } = useEditor.getState();
    if (size) fitView(component, sideView, size, setView);
  };
  return (
    <span className="sb-group">
      <button
        type="button"
        className="icon-btn"
        title={t("editor.zoomOut")}
        aria-label={t("editor.zoomOut")}
        onClick={() => zoomBy(1 / ZOOM_STEP)}
      >
        <Icon of={Minus} size={14} />
      </button>
      <button type="button" className="sb-btn" title={t("editor.fit")} onClick={fit}>
        {Math.round((zoom / PX_PER_MM) * 100)} %
      </button>
      <button
        type="button"
        className="icon-btn"
        title={t("editor.zoomIn")}
        aria-label={t("editor.zoomIn")}
        onClick={() => zoomBy(ZOOM_STEP)}
      >
        <Icon of={Plus} size={14} />
      </button>
    </span>
  );
}

function SnapStepMenu() {
  const { t } = useI18n();
  const { snap, setSnap } = useEditor();
  const label = (v: string) => (Number(v) ? formatMm(v, t) : t("editor.off"));
  return (
    <MenuButton
      label={t("editor.snap")}
      value={String(snap)}
      options={SNAP_STEPS.map((v) => ({ value: v, label: label(v) }))}
      onChange={(v) => setSnap(Number(v))}
    >
      <Icon of={Grid3x3} size={14} />
      {t("editor.snap")} {label(String(snap))}
    </MenuButton>
  );
}

export function StatusBar({ component, cursor }: Props) {
  const { t } = useI18n();
  const { showGuides, setShowGuides } = useEditor();
  return (
    <div className="statusbar">
      <span className="sb-text">
        {component.name} · {formatSizeMm(component.width, component.height, t)}
      </span>
      <BoardPrintHint component={component} />
      <span className="sb-text">
        {cursor ? formatMm(`${cursor.x.toFixed(1)}, ${cursor.y.toFixed(1)}`, t) : ""}
      </span>
      <span className="grow" />
      <SnapStepMenu />
      <button
        type="button"
        className="sb-btn"
        aria-pressed={showGuides}
        onClick={() => setShowGuides(!showGuides)}
      >
        <Icon of={Ruler} size={14} />
        {t("editor.guides")}
      </button>
      <ZoomControls component={component} />
    </div>
  );
}
