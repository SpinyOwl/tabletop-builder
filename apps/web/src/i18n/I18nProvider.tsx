import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { format, LOCALES, type Locale } from "./locale";
import { MESSAGES } from "./messages";
import { I18nContext, type I18n } from "./context";
import { readSetting, writeSetting } from "../app/settings";

function initialLocale(): Locale {
  const saved = readSetting("locale");
  return LOCALES.includes(saved as Locale) ? (saved as Locale) : "ru";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    writeSetting("locale", next);
  }, []);

  const value = useMemo<I18n>(
    () => ({ locale, setLocale, t: (key, vars) => format(MESSAGES[locale][key], vars) }),
    [locale, setLocale],
  );

  return <I18nContext value={value}>{children}</I18nContext>;
}
