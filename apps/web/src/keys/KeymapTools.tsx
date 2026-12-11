import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { useKeymap } from "../keymap/keymapStore";
import { usePlatform } from "../platform/context";
import { Icon } from "../ui/Icon";
import { KEYMAP_FILE_NAME, keymapFromJson, keymapToJson } from "./keymapFile";
import { KEYMAP_PRESETS, presetOf } from "./presets";

const CUSTOM = "custom";

/** Preset picker and saving / loading the keys as a JSON file. */
export function KeymapTools() {
  const { t } = useI18n();
  const platform = usePlatform();
  const overrides = useKeymap((s) => s.overrides);
  const [message, setMessage] = useState<string | null>(null);
  const preset = presetOf(overrides)?.id ?? CUSTOM;

  const choose = (id: string) => {
    const chosen = KEYMAP_PRESETS.find((p) => p.id === id);
    if (chosen) useKeymap.getState().replaceAll(chosen.overrides);
  };
  const save = () =>
    platform.files.saveAs(
      KEYMAP_FILE_NAME,
      new TextEncoder().encode(keymapToJson(overrides)),
      "application/json",
    );
  const load = async () => {
    const [picked] = await platform.files.pick({ accept: [".json", "application/json"] });
    if (!picked) return;
    try {
      useKeymap.getState().replaceAll(keymapFromJson(new TextDecoder().decode(picked.data)));
      setMessage(t("keys.imported", { name: picked.name }));
    } catch {
      setMessage(t("keys.importFailed", { error: t("keys.notKeymap") }));
    }
  };

  return (
    <div className="toolbar keys-tools">
      <label className="keys-preset">
        <span className="muted">{t("keys.preset")}</span>
        <select value={preset} onChange={(e) => choose(e.target.value)}>
          {KEYMAP_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {t(p.label)}
            </option>
          ))}
          {preset === CUSTOM && <option value={CUSTOM}>{t("keys.preset.custom")}</option>}
        </select>
      </label>
      <button type="button" className="btn small" onClick={() => void save()}>
        <Icon of={Download} size={14} /> {t("keys.export")}
      </button>
      <button type="button" className="btn small" onClick={() => void load()}>
        <Icon of={Upload} size={14} /> {t("keys.import")}
      </button>
      {message && (
        <span className="muted" role="status">
          {message}
        </span>
      )}
    </div>
  );
}
