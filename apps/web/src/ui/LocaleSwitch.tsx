import { Languages } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { languageName } from "../i18n/languageName";
import { LocalePicker } from "../language/LocalePicker";
import { PICKER_FROM } from "../language/localeOptions";
import { Icon } from "./Icon";

interface Props {
  locales: readonly string[];
  value: string;
  onChange(code: string): void;
  /** Shows "Texts" before the buttons: the card-text language shared by every tab. */
  labelled?: boolean;
}

/**
 * RU / EN … buttons for the content language, or one picker when the project
 * has many; hidden for a one-language project.
 */
export function LocaleSwitch({ locales, value, onChange, labelled = false }: Props) {
  const { t, locale: ui } = useI18n();
  if (locales.length < 2) return null;
  const buttons =
    locales.length >= PICKER_FROM ? (
      <LocalePicker locales={locales} value={value} onChange={onChange} />
    ) : (
      <div className="seg" role="group" aria-label={t("lang.preview")}>
        {locales.map((code) => (
          <button
            key={code}
            type="button"
            aria-pressed={code === value}
            title={languageName(code, ui)}
            onClick={() => onChange(code)}
          >
            {code.toUpperCase()}
          </button>
        ))}
      </div>
    );
  if (!labelled) return buttons;
  return (
    <span className="locale-switch" title={t("lang.sharedHint")}>
      <span className="locale-label muted">
        <Icon of={Languages} size={14} />
        <span className="tb-label">{t("lang.texts")}</span>
      </span>
      {buttons}
    </span>
  );
}
