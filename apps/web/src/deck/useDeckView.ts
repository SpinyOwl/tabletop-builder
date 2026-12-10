import { useMemo } from "react";
import { expandDeck, shownLocale, type Deck, type Project } from "@ttb/core";
import { usePreviewLocale } from "../state/previewLocale";

/** The deck as cards in the preview language, with the rows it was built from. */
export function useDeckView(project: Project, deck: Deck) {
  const { chosen, choose } = usePreviewLocale();
  const locale = shownLocale(project, chosen);
  const req = useMemo(
    () => ({ locale, fallback: project.defaultLocale }),
    [locale, project.defaultLocale],
  );
  const expanded = useMemo(() => expandDeck(project, deck, req), [project, deck, req]);
  const table = project.tables.find((t) => t.id === deck.table);
  return { req, choose, table, ...expanded };
}
