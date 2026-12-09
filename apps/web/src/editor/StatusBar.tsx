import type { Component } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useEditor } from "./editorStore";
import { formatMm, formatSizeMm } from "./units";
import { fitView, viewportSize, zoomAtCentre } from "./view";

const SNAP_STEPS = [0, 0.1, 0.5, 1, 2, 5];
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
    if (size) fitView(component, size, useEditor.getState().setView);
  };
  return (
    <>
      <button
        type="button"
        className="icon-btn"
        title={t("editor.zoomOut")}
        onClick={() => zoomBy(1 / ZOOM_STEP)}
      >
        −
      </button>
      <button type="button" className="linklike" title={t("editor.fit")} onClick={fit}>
        {Math.round((zoom / PX_PER_MM) * 100)}%
      </button>
      <button
        type="button"
        className="icon-btn"
        title={t("editor.zoomIn")}
        onClick={() => zoomBy(ZOOM_STEP)}
      >
        +
      </button>
    </>
  );
}

export function StatusBar({ component, cursor }: Props) {
  const { t } = useI18n();
  const { snap, showGuides, setSnap, setShowGuides } = useEditor();
  return (
    <div className="statusbar mono">
      <span>{formatSizeMm(component.width, component.height, t)}</span>
      <span>{cursor ? formatMm(`${cursor.x.toFixed(1)}, ${cursor.y.toFixed(1)}`, t) : ""}</span>
      <span className="grow" />
      <label className="f-inline">
        {t("editor.snap")}
        <select value={snap} onChange={(e) => setSnap(Number(e.target.value))}>
          {SNAP_STEPS.map((v) => (
            <option key={v} value={v}>
              {v ? formatMm(v, t) : t("editor.off")}
            </option>
          ))}
        </select>
      </label>
      <label className="f-inline">
        <input
          type="checkbox"
          checked={showGuides}
          onChange={(e) => setShowGuides(e.target.checked)}
        />
        {t("editor.guides")}
      </label>
      <ZoomControls component={component} />
    </div>
  );
}
