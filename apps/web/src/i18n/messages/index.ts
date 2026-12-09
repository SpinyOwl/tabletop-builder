import type { Locale } from "../locale";
import { shellMessages } from "./shell";

/** Messages split by app area; each area adds its part here. */
const PARTS = [shellMessages] as const;

type KeysOf<P> = P extends { ru: infer R } ? keyof R : never;
export type MessageKey = KeysOf<(typeof PARTS)[number]>;

function merge(locale: Locale): Record<MessageKey, string> {
  return Object.assign({}, ...PARTS.map((p) => p[locale])) as Record<MessageKey, string>;
}

export const MESSAGES: Record<Locale, Record<MessageKey, string>> = {
  ru: merge("ru"),
  en: merge("en"),
};
