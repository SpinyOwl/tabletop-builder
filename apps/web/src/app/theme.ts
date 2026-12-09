import { useCallback, useEffect, useState } from "react";
import { readSetting, writeSetting } from "./settings";

export type ThemeMode = "auto" | "light" | "dark";
export type ResolvedTheme = Exclude<ThemeMode, "auto">;
export const THEME_MODES: readonly ThemeMode[] = ["auto", "light", "dark"];

const DARK_QUERY = "(prefers-color-scheme: dark)";

function initialTheme(): ThemeMode {
  const saved = readSetting("theme");
  return THEME_MODES.includes(saved as ThemeMode) ? (saved as ThemeMode) : "auto";
}

function systemTheme(): ResolvedTheme {
  return window.matchMedia?.(DARK_QUERY).matches ? "dark" : "light";
}

/** The stylesheet only knows light and dark, so "auto" is resolved here. */
export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  return mode === "auto" ? systemTheme() : mode;
}

function applyTheme(mode: ThemeMode): void {
  document.documentElement.dataset.theme = resolveTheme(mode);
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeMode>(initialTheme);

  useEffect(() => {
    applyTheme(theme);
    if (theme !== "auto" || !window.matchMedia) return;
    const query = window.matchMedia(DARK_QUERY);
    const follow = () => applyTheme("auto");
    query.addEventListener("change", follow);
    return () => query.removeEventListener("change", follow);
  }, [theme]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    writeSetting("theme", next);
  }, []);

  return { theme, setTheme };
}
