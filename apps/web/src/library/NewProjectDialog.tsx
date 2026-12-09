import { useState } from "react";
import type { ProjectPreset } from "@ttb/core";
import { PRESETS } from "./presets";
import { Dialog } from "../ui/Dialog";
import { useI18n } from "../i18n/useI18n";

interface Props {
  initialPreset: ProjectPreset;
  onCreate(name: string, preset: ProjectPreset): void;
  onClose(): void;
}

export function NewProjectDialog({ initialPreset, onCreate, onClose }: Props) {
  const { t } = useI18n();
  const [name, setName] = useState(t("new.defaultName"));
  const [preset, setPreset] = useState<ProjectPreset>(initialPreset);

  return (
    <Dialog title={t("new.title")} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onCreate(name.trim(), preset);
        }}
      >
        <label className="field">
          <span>{t("common.name")}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <fieldset className="choices">
          {PRESETS.map((p) => (
            <label key={p} className="choice">
              <input
                type="radio"
                name="preset"
                value={p}
                checked={preset === p}
                onChange={() => setPreset(p)}
              />
              <strong>{t(`preset.${p}`)}</strong>
              <span className="muted">{t(`preset.${p}.hint`)}</span>
            </label>
          ))}
        </fieldset>
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button type="submit" className="btn primary">
            {t("common.create")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
