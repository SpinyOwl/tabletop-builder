import { useCallback, useEffect, useState } from "react";
import { readSetting, writeSetting } from "./settings";

export type ThemeMode = "auto" | "light" | "dark";
export const THEME_MODES: readonly ThemeMode[] = ["auto", "light", "dark"];

function initialTheme(): ThemeMode {
  const saved = readSetting("theme");
  return THEME_MODES.includes(saved as ThemeMode) ? (saved as ThemeMode) : "auto";
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeMode>(initialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "auto") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
  }, [theme]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    writeSetting("theme", next);
  }, []);

  return { theme, setTheme };
}
