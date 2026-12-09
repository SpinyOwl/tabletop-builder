import { useI18n } from "../i18n/useI18n";
import { languageName } from "../i18n/languageName";

interface Props {
  locales: readonly string[];
  value: string;
  onChange(code: string): void;
}

/** RU / EN … buttons for the content language; hidden for a one-language project. */
export function LocaleSwitch({ locales, value, onChange }: Props) {
  const { t, locale: ui } = useI18n();
  if (locales.length < 2) return null;
  return (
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
}
