import type { ReactNode } from "react";
import { useI18n } from "../i18n/useI18n";
import { LOCALES, type Locale } from "../i18n/messages";
import { AutoThemeIcon, GlobeIcon, MoonIcon, SunIcon } from "./icons";
import { MenuButton } from "./MenuButton";
import { THEME_MODES, useTheme, type ThemeMode } from "./theme";

/** Language names in their own language, so anyone can find theirs. */
const LOCALE_NAMES: Record<Locale, string> = { ru: "Русский", en: "English" };

const THEME_ICONS: Record<ThemeMode, ReactNode> = {
  auto: <AutoThemeIcon />,
  light: <SunIcon />,
  dark: <MoonIcon />,
};

export function LanguageMenu() {
  const { t, locale, setLocale } = useI18n();
  return (
    <MenuButton
      label={t("lang.label")}
      value={locale}
      options={LOCALES.map((l) => ({ value: l, label: LOCALE_NAMES[l] }))}
      onChange={setLocale}
    >
      <GlobeIcon />
      <span className="mono">{locale.toUpperCase()}</span>
    </MenuButton>
  );
}

export function ThemeMenu() {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  return (
    <MenuButton
      label={t("theme.label")}
      value={theme}
      options={THEME_MODES.map((m) => ({ value: m, label: t(`theme.${m}`), icon: THEME_ICONS[m] }))}
      onChange={setTheme}
    >
      {THEME_ICONS[theme]}
    </MenuButton>
  );
}
