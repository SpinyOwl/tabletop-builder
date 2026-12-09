import type { Localized } from "@ttb/core";
import { variableInput } from "./variableValue";

interface Props {
  /** Accessible name; each language's input gets the language code appended. */
  label: string;
  locales: readonly string[];
  value: Localized | undefined;
  type?: "text" | "color";
  onChange(locale: string, raw: string): void;
}

/** One input per language, or a single input when there is one language. */
export function LocaleInputs({ label, locales, value, type = "text", onChange }: Props) {
  const several = locales.length > 1;
  return (
    <div className="res-values">
      {locales.map((locale) => (
        <label key={locale} className="res-value">
          {several && <span className="mono muted">{locale}</span>}
          <input
            aria-label={several ? `${label} ${locale}` : label}
            type={type}
            value={variableInput(value ?? null, locale)}
            onChange={(e) => onChange(locale, e.target.value)}
          />
        </label>
      ))}
    </div>
  );
}
