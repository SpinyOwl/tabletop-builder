import { useDeferredValue, useMemo } from "react";
import {
  isBlank,
  languageValues,
  type Deck,
  type DeckCard,
  type DeckProblem,
  type LocaleRequest,
  type Project,
  type Table,
} from "@ttb/core";
import { useFontsLoaded } from "../editor/useRenderContext";
import type { I18n } from "../i18n/context";
import { useI18n } from "../i18n/useI18n";
import { cardIssues, type CardIssue } from "../workbench/cardIssues";

/** What is wrong with the cards of each row, in plain words, by row id. */
export type RowProblems = ReadonlyMap<string, string[]>;

export interface ProblemInput {
  deck: Deck;
  table: Table | undefined;
  cards: readonly DeckCard[];
  /** From expanding the deck: bad copy counts and unknown variants name a row. */
  problems: readonly DeckProblem[];
  /** Drawn-card problems of this deck (text overflow, missing image). */
  issues: readonly CardIssue[];
  req: LocaleRequest;
}

/** Translatable cells of the row with no text in the shown language. */
function untranslated(table: Table, row: DeckCard["row"], req: LocaleRequest): string[] {
  return table.columns
    .filter((c) => c.translatable)
    .filter((c) => isBlank(languageValues(row.cells[c.id], req.fallback)[req.locale]))
    .map((c) => c.name);
}

/** Collects every problem of the deck's cards under the row they come from. */
export function rowProblems(input: ProblemInput, t: I18n["t"]): RowProblems {
  const { deck, table, cards, problems, issues, req } = input;
  const found = new Map<string, string[]>();
  const add = (rowId: string | undefined, text: string) => {
    if (rowId !== undefined) found.set(rowId, [...(found.get(rowId) ?? []), text]);
  };
  const rowOf = new Map(cards.map((card) => [card.index, card.row.id]));
  for (const issue of issues) {
    if (issue.deck !== deck.id) continue;
    const key = issue.kind === "overflow" ? "deck.issueOverflow" : "deck.issueNoImage";
    add(rowOf.get(issue.card), t(key, { layer: issue.layer }));
  }
  for (const p of problems) {
    if (p.kind === "badCount") add(p.row, t("deck.issueBadCount"));
    if (p.kind === "unknownVariant") add(p.row, t("deck.issueVariant", { value: p.value }));
  }
  const rows = new Map(cards.map((card) => [card.row.id, card.row]));
  for (const row of table ? rows.values() : []) {
    const columns = untranslated(table!, row, req);
    if (columns.length > 0) {
      add(row.id, t("deck.issueUntranslated", { locale: req.locale, columns: columns.join(", ") }));
    }
  }
  return found;
}

/**
 * Problems of the deck's cards by row, kept up to date. Drawing every card
 * to find overflow is shared with the Problems panel and trails behind edits.
 */
export function useRowProblems(project: Project, input: Omit<ProblemInput, "issues">): RowProblems {
  const { t } = useI18n();
  const fonts = useFontsLoaded();
  const drawn = useDeferredValue(project);
  const issues = useMemo(() => cardIssues(drawn, fonts), [drawn, fonts]);
  const { deck, table, cards, problems, req } = input;
  return useMemo(
    () => rowProblems({ deck, table, cards, problems, issues, req }, t),
    [deck, table, cards, problems, issues, req, t],
  );
}

/** Rows whose cards the deck has edited by hand («Только эта карта»). */
export function hasOwnEdits(deck: Deck, rowId: string): boolean {
  return Object.keys(deck.overrides[rowId] ?? {}).length > 0;
}
