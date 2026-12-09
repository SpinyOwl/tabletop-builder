import { createContext } from "react";
import type { Locale, MessageKey, Vars } from "./messages";

export interface I18n {
  locale: Locale;
  setLocale(locale: Locale): void;
  t(key: MessageKey, vars?: Vars): string;
}

export const I18nContext = createContext<I18n | null>(null);
