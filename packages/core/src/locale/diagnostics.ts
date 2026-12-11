import { sharedBackMismatch, type BackMismatch } from "../data/backs";
import { expandDeck, type DeckProblem } from "../data/deck";
import type { Table } from "../model/data";
import type { Project } from "../model/project";
import { brokenReferences, type BrokenReference } from "../tree/references";
import { isBlank } from "./localize";

/** Deck problems that a broken reference does not already report. */
export type DeckDiagnostic = Extract<
  DeckProblem,
  { kind: "badCount" | "unknownVariant" | "badFilter" }
>;

/**
 * A problem shown before export and by the CLI. Problems that need a
 * renderer (text overflow, a bound image with no file) are found by it.
 */
export type Diagnostic =
  | { kind: "untranslated"; table: string; row: string; column: string; locale: string }
  | { kind: "nameClash"; name: string; table: string }
  | { kind: "badBack"; component: string; back: string; reason: BackMismatch }
  | DeckDiagnostic
  | BrokenReference;

function untranslatedIn(table: Table, locales: string[]): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const column of table.columns.filter((c) => c.translatable)) {
    for (const row of table.rows) {
      const cell = row.cells[column.id];
      const values = cell !== null && typeof cell === "object" ? cell : {};
      for (const locale of locales.filter((l) => isBlank(values[l]))) {
        out.push({ kind: "untranslated", table: table.id, row: row.id, column: column.id, locale });
      }
    }
  }
  return out;
}

/** Every translatable cell with no text in some project language. */
export function untranslatedCells(project: Project): Diagnostic[] {
  return project.tables.flatMap((t) => untranslatedIn(t, project.locales));
}

/** Project variables shadowed by a column of the same name ({{x}} picks the column). */
export function nameClashes(project: Project): Diagnostic[] {
  const names = new Set(Object.keys(project.variables));
  return project.tables.flatMap((t) =>
    t.columns
      .filter((c) => names.has(c.name))
      .map((c): Diagnostic => ({ kind: "nameClash", name: c.name, table: t.id })),
  );
}

const isDeckDiagnostic = (p: DeckProblem): p is DeckDiagnostic =>
  p.kind !== "noTemplate" && p.kind !== "noTable";

/** Bad copy counts, unknown variants and broken filters of every deck. */
export function deckDiagnostics(project: Project): Diagnostic[] {
  const req = { locale: project.defaultLocale, fallback: project.defaultLocale };
  return project.decks.flatMap((deck) =>
    expandDeck(project, deck, req).problems.filter(isDeckDiagnostic),
  );
}

/** Components whose shared back does not fit them (size, outline, kind…). */
export function backDiagnostics(project: Project): Diagnostic[] {
  return project.components.flatMap((c): Diagnostic[] => {
    const reason = sharedBackMismatch(project, c);
    return reason && c.sharedBack
      ? [{ kind: "badBack", component: c.id, back: c.sharedBack, reason }]
      : [];
  });
}

export function projectDiagnostics(project: Project): Diagnostic[] {
  return [
    ...brokenReferences(project),
    ...untranslatedCells(project),
    ...nameClashes(project),
    ...deckDiagnostics(project),
    ...backDiagnostics(project),
  ];
}
