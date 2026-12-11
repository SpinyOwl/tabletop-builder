import type { LucideIcon } from "lucide-react";
import { Eye, WrapText } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";

function Toggle({
  icon,
  label,
  on,
  onToggle,
}: {
  icon: LucideIcon;
  label: string;
  on: boolean;
  onToggle(on: boolean): void;
}) {
  return (
    <button
      type="button"
      className="btn small tb-toggle"
      aria-pressed={on}
      title={label}
      onClick={() => onToggle(!on)}
    >
      <Icon of={icon} size={14} />
      <span className="tb-label-late">{label}</span>
    </button>
  );
}

export interface CodeViewFlags {
  wrap: boolean;
  setWrap(on: boolean): void;
  preview: boolean;
  setPreview(on: boolean): void;
}

/** The code tab's view switches: line wrapping and, for markup, the live preview. */
export function CodeToolbar({ flags, markup }: { flags: CodeViewFlags; markup: boolean }) {
  const { t } = useI18n();
  return (
    <>
      <Toggle icon={WrapText} label={t("code.wrap")} on={flags.wrap} onToggle={flags.setWrap} />
      {markup && (
        <Toggle
          icon={Eye}
          label={t("code.preview")}
          on={flags.preview}
          onToggle={flags.setPreview}
        />
      )}
    </>
  );
}
