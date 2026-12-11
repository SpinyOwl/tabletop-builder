import { useEffect, useMemo, useState } from "react";
import { useStore } from "zustand";
import { useI18n } from "../../i18n/useI18n";
import { usePlatform } from "../../platform/context";
import { useProjectStore } from "../../state/context";
import { Row } from "../fields";
import { FONTS } from "../fonts";
import { Hint } from "../../ui/Hint";
import { UPLOAD_OPTION, useUploads } from "../../resources/useUploads";

/**
 * Installed families, where export can read their files (desktop). Listed on
 * first use: the system scan takes a moment.
 */
function useSystemFonts(): { families: string[]; load(): void } {
  const { fonts } = usePlatform();
  const [families, setFamilies] = useState<string[] | null>(null);
  const usable = !!fonts.loadSystemFont;
  return {
    families: families ?? [],
    load() {
      if (usable && families === null) {
        setFamilies([]);
        void fonts.listSystemFonts().then(setFamilies);
      }
    },
  };
}

interface Props {
  value: string;
  onChange(family: string): void;
}

/** Font family: the project's uploaded fonts, the built-in ones and, on desktop, system fonts. */
export function FontField({ value, onChange }: Props) {
  const { t } = useI18n();
  const project = useStore(useProjectStore(), (s) => s.project);
  const system = useSystemFonts();
  const { uploadFonts } = useUploads();
  const pick = (choice: string) => {
    if (choice !== UPLOAD_OPTION) return onChange(choice);
    void uploadFonts().then(([family]) => family && onChange(family));
  };
  const { load } = system;
  const uploaded = useMemo(
    () => [...new Set(project?.fonts.map((f) => f.family))].sort(),
    [project?.fonts],
  );
  const known = new Set([...uploaded, ...FONTS]);
  const systemOnly = system.families.filter((f) => !known.has(f));
  const isSystem = systemOnly.includes(value);
  // A system font already in use is listed at once, so its name shows.
  useEffect(() => {
    if (!known.has(value)) load();
  });

  const group = (label: string, families: readonly string[]) =>
    families.length > 0 && (
      <optgroup label={label}>
        {families.map((f) => (
          <option key={f} value={f} style={{ fontFamily: f }}>
            {f}
          </option>
        ))}
      </optgroup>
    );

  return (
    <>
      <Row label={t("editor.font")}>
        <select
          value={value}
          onFocus={load}
          onPointerDown={load}
          onChange={(e) => pick(e.target.value)}
        >
          {!known.has(value) && !isSystem && <option value={value}>{value}</option>}
          {group(t("font.project"), uploaded)}
          {group(t("font.builtin"), FONTS)}
          {group(t("font.system", { count: systemOnly.length }), systemOnly)}
          <option value={UPLOAD_OPTION}>{t("font.upload")}</option>
        </select>
      </Row>
      {isSystem && <Hint text={t("font.systemHint")} />}
    </>
  );
}
