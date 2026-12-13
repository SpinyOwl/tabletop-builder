import { useState } from "react";
import type { Template } from "@ttb/core";
import type { RenderContext } from "@ttb/render-svg";
import { useI18n } from "../i18n/useI18n";
import { Dialog } from "../ui/Dialog";
import { PlyStack3D } from "./PlyStack3D";
import { DEFAULT_TILT } from "./stackLayers";

const VIEW_WIDTH = 320;
const MAX_SPREAD = 80;

interface Props {
  template: Template;
  ctx: RenderContext;
  onClose(): void;
}

/** The card's layers in 3D: drag to turn, «Разнос» pulls the sheets apart. */
export function Ply3DDialog({ template, ctx, onClose }: Props) {
  const { t } = useI18n();
  const [tilt, setTilt] = useState(DEFAULT_TILT);
  const [spread, setSpread] = useState(MAX_SPREAD / 2);
  return (
    <Dialog title={t("plies.view3dTitle", { name: template.name })} onClose={onClose} wide>
      <PlyStack3D
        template={template}
        ctx={ctx}
        spread={spread}
        tilt={tilt}
        onTilt={setTilt}
        width={VIEW_WIDTH}
      />
      <div className="ply3d-controls">
        <label>
          {t("plies.apart")}
          <input
            type="range"
            min={0}
            max={MAX_SPREAD}
            value={spread}
            onChange={(e) => setSpread(Number(e.target.value))}
          />
        </label>
        <button type="button" onClick={() => setTilt(DEFAULT_TILT)}>
          {t("plies.resetTilt")}
        </button>
        <button type="button" onClick={onClose}>
          {t("plies.close")}
        </button>
      </div>
      <p className="muted">{t("plies.view3dHint")}</p>
    </Dialog>
  );
}
