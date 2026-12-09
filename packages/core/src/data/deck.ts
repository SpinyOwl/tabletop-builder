import type { Binding } from "../model/binding";
import type { Component } from "../model/component";
import type { Deck, Row, Table } from "../model/data";
import type { Project } from "../model/project";
import type { LocaleRequest } from "../locale/localize";
import { rowField, type CardScope } from "./cardFields";
import { conditionsHold, evaluate, ExprError, parseExpr, truthy } from "./expr/index";
import { withPatches } from "./patches";
import { findComponent, resolveComponent } from "./variants";

/** One card of an expanded deck, ready to render. */
export interface DeckCard {
  row: Row;
  /** 1-based position in the deck and copy number of the row. */
  index: number;
  copy: number;
  /** Template (or the row's variant) with the card's own edits applied. */
  component: Component;
}

export type DeckProblem =
  | { kind: "noTemplate" | "noTable"; deck: string }
  | { kind: "badCount"; deck: string; row: string }
  | { kind: "unknownVariant"; deck: string; row: string; value: string }
  | { kind: "badFilter"; deck: string; message: string };

export interface ExpandedDeck {
  cards: DeckCard[];
  problems: DeckProblem[];
}

type RowScope = (row: Row) => CardScope;

function rowScope(project: Project, table: Table, req: LocaleRequest): RowScope {
  return (row) => ({ project, table, row, index: 0, copy: 1, total: 0, date: "", req });
}

/** Rows the deck's filter keeps; a broken filter keeps every row and is reported. */
function filterRows(deck: Deck, rows: Row[], scopeOf: RowScope, problems: DeckProblem[]): Row[] {
  const filter: Binding | undefined = deck.filter;
  if (filter?.kind !== "when" && filter?.kind !== "expr") return rows;
  const reader = (row: Row) => (name: string) => rowField(scopeOf(row), name)?.value;
  if (filter.kind === "when") {
    return rows.filter((row) => conditionsHold(filter.conditions, filter.combine, reader(row)));
  }
  try {
    const tree = parseExpr(filter.expr);
    return rows.filter((row) => truthy(evaluate(tree, reader(row))));
  } catch (error) {
    if (!(error instanceof ExprError)) throw error;
    problems.push({ kind: "badFilter", deck: deck.id, message: error.message });
    return rows;
  }
}

function copiesOf(deck: Deck, table: Table, row: Row, problems: DeckProblem[]): number {
  const column = table.columns.find((c) => c.id === deck.countColumn);
  if (!column) return 1;
  const value = row.cells[column.id];
  if (value === undefined || value === null || value === "") return 1;
  const n = typeof value === "number" ? value : Number(value);
  if (Number.isInteger(n) && n >= 0) return n;
  problems.push({ kind: "badCount", deck: deck.id, row: row.id });
  return 1;
}

function templateOf(
  project: Project,
  deck: Deck,
  row: Row,
  fallback: Component,
  problems: DeckProblem[],
): Component {
  const value = deck.templateColumn === undefined ? undefined : row.cells[deck.templateColumn];
  if (value === undefined || value === null || value === "" || typeof value === "object") {
    return fallback;
  }
  const variant = findComponent(project, String(value));
  if (variant) return resolveComponent(project, variant);
  problems.push({ kind: "unknownVariant", deck: deck.id, row: row.id, value: String(value) });
  return fallback;
}

/**
 * Every card of a deck in order: filtered rows, each repeated by its count,
 * drawn with the row's variant (or the deck template) and the card's own edits.
 */
export function expandDeck(project: Project, deck: Deck, req: LocaleRequest): ExpandedDeck {
  const problems: DeckProblem[] = [];
  const template = findComponent(project, deck.template);
  const table = project.tables.find((t) => t.id === deck.table);
  if (!template) problems.push({ kind: "noTemplate", deck: deck.id });
  if (!table) problems.push({ kind: "noTable", deck: deck.id });
  if (!template || !table) return { cards: [], problems };

  const base = resolveComponent(project, template);
  const cards: DeckCard[] = [];
  for (const row of filterRows(deck, table.rows, rowScope(project, table, req), problems)) {
    const copies = copiesOf(deck, table, row, problems);
    if (copies === 0) continue;
    const drawn = templateOf(project, deck, row, base, problems);
    const component = withPatches(drawn, deck.overrides[row.id] ?? {});
    for (let copy = 1; copy <= copies; copy++) {
      cards.push({ row, index: cards.length + 1, copy, component });
    }
  }
  return { cards, problems };
}
