import { useState } from "react";
import { nextNumberedName, type ProjectPreset } from "@ttb/core";
import { PRESETS } from "./presets";
import { Dialog } from "../ui/Dialog";
import { useI18n } from "../i18n/useI18n";

interface Props {
  initialPreset: ProjectPreset;
  /** Names of the projects already in the library; the suggested name avoids them. */
  taken: readonly string[];
  onCreate(name: string, preset: ProjectPreset): void;
  onClose(): void;
}

/** The preset's name, numbered when the library already has a project called so. */
function suggestedName(title: string, taken: ReadonlySet<string>): string {
  return taken.has(title) ? nextNumberedName(title, taken) : title;
}

export function NewProjectDialog({ initialPreset, taken, onCreate, onClose }: Props) {
  const { t } = useI18n();
  const [preset, setPreset] = useState<ProjectPreset>(initialPreset);
  // The name follows the chosen preset until the user types one.
  const [typed, setTyped] = useState<string | null>(null);
  const title = preset === "blank" ? t("new.blankName") : t(`preset.${preset}`);
  const name = typed ?? suggestedName(title, new Set(taken));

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
          <input value={name} onChange={(e) => setTyped(e.target.value)} required />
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
