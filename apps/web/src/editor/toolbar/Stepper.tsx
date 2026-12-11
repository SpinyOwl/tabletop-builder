import { Minus, Plus } from "lucide-react";
import { useI18n } from "../../i18n/useI18n";
import { Icon } from "../../ui/Icon";

interface Props {
  label: string;
  value: number;
  onChange(v: number): void;
  min?: number;
  disabled?: boolean;
}

/** A whole number with − and + buttons, labelled in place: compact enough for the tool bar. */
export function Stepper({ label, value, onChange, min = 0, disabled = false }: Props) {
  const { t } = useI18n();
  const button = (delta: -1 | 1) => (
    <button
      type="button"
      className="icon-btn"
      aria-label={t(delta < 0 ? "toolbar.less" : "toolbar.more")}
      disabled={disabled || value + delta < min}
      onClick={() => onChange(value + delta)}
    >
      <Icon of={delta < 0 ? Minus : Plus} size={12} />
    </button>
  );
  return (
    <span className="stepper" role="group" aria-label={label}>
      <span className="cb-text">{label}</span>
      {button(-1)}
      <output>{value}</output>
      {button(1)}
    </span>
  );
}
