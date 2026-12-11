import type { ProjectPreset } from "@ttb/core";
import {
  CircleGauge,
  CodeXml,
  IdCard,
  Layers,
  LayoutGrid,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { PRESETS } from "./presets";

const PRESET_ICONS: Record<ProjectPreset, LucideIcon> = {
  deck: Layers,
  character: IdCard,
  board: LayoutGrid,
  html: CodeXml,
  dial: CircleGauge,
  blank: Sparkles,
};

interface Props {
  onPreset(p: ProjectPreset): void;
  onDemo(): void;
}

/** "Start from a preset" row under the project grid. */
export function PresetList({ onPreset, onDemo }: Props) {
  const { t } = useI18n();
  return (
    <section className="presets-section">
      <h2 className="presets-title">
        {t("library.presets")}
        <span>{t("library.presetsHint")}</span>
      </h2>
      <div className="presets">
        {PRESETS.filter((p) => p !== "blank").map((p) => (
          <PresetButton
            key={p}
            icon={PRESET_ICONS[p]}
            title={t(`preset.${p}`)}
            hint={t(`preset.${p}.hint`)}
            onClick={() => onPreset(p)}
          />
        ))}
        <PresetButton
          icon={Sparkles}
          title={t("library.demo")}
          hint={t("library.demoHint")}
          onClick={onDemo}
        />
      </div>
    </section>
  );
}

function PresetButton(props: { icon: LucideIcon; title: string; hint: string; onClick(): void }) {
  return (
    <button type="button" className="lib-preset" onClick={props.onClick}>
      <span className="lib-preset-pic">
        <Icon of={props.icon} size={22} />
      </span>
      <span>
        <strong>{props.title}</strong>
        <small>{props.hint}</small>
      </span>
    </button>
  );
}
