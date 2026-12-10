import { useMemo, useState } from "react";
import { projectTexts, type Project, type ProjectText } from "@ttb/core";

/** A language picked on the tab, or `fallback` once the project drops it. */
function useLanguage(project: Project, initial: string) {
  const [picked, pick] = useState(initial);
  const value = project.locales.includes(picked) ? picked : project.defaultLocale;
  return [value, pick] as const;
}

function matches(text: ProjectText, words: readonly string[]): boolean {
  const haystack = [text.label, ...Object.values(text.values)].join("\n").toLowerCase();
  return words.every((w) => haystack.includes(w));
}

/**
 * What the Translations tab shows: every project text in a source → target
 * language pair, optionally only the untranslated ones or those matching a search.
 */
export function useTranslationsView(project: Project) {
  const firstOther = project.locales.find((l) => l !== project.defaultLocale);
  const [source, setSource] = useLanguage(project, project.defaultLocale);
  const [target, setTarget] = useLanguage(project, firstOther ?? project.defaultLocale);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [query, setQuery] = useState("");
  const texts = useMemo(() => projectTexts(project), [project]);
  const missing = texts.filter((t) => !t.values[target]).length;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = texts.filter((t) => (!onlyMissing || !t.values[target]) && matches(t, words));
  return {
    texts,
    shown,
    missing,
    source,
    setSource,
    target,
    setTarget,
    onlyMissing,
    toggleMissing: () => setOnlyMissing((was) => !was),
    query,
    setQuery,
  };
}

export type TranslationsView = ReturnType<typeof useTranslationsView>;
