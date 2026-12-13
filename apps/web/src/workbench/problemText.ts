import { useDeferredValue, useMemo } from "react";
import { projectDiagnostics, type Diagnostic, type Project, type ResourceRef } from "@ttb/core";
import type { I18n } from "../i18n/context";
import type { MessageKey } from "../i18n/messages";
import { useFontsLoaded } from "../editor/useRenderContext";
import { useI18n } from "../i18n/useI18n";
import { cardIssues, type CardIssue } from "./cardIssues";
import { mechanicsProblems } from "./mechanicsProblems";
import { plyProblems } from "./plyProblems";
import { shapeProblems } from "./shapeProblems";

type Translate = I18n["t"];

const BROKEN: Partial<Record<ResourceRef["kind"], MessageKey>> = {
  template: "problems.missingTemplate",
  table: "problems.missingTable",
  asset: "problems.missingAsset",
};

/** Name a person sees for a resource; keyed resources are their own name. */
export function resourceName(project: Project, ref: ResourceRef): string {
  const lists = {
    template: project.templates,
    deck: project.decks,
    table: project.tables,
    asset: project.assets,
    printProfile: project.printProfiles,
  } as const;
  if (ref.kind === "icon") return `:${ref.id}:`;
  if (!(ref.kind in lists)) return ref.id;
  const list: readonly { id: string; name: string }[] = lists[ref.kind as keyof typeof lists];
  return list.find((x) => x.id === ref.id)?.name ?? ref.id;
}

export interface Problem {
  text: string;
  /** Where to go to fix it, when that resource has an editor. */
  target?: ResourceRef | undefined;
  /** The card of the target deck to show. */
  card?: number;
}

function deckRow(project: Project, deckId: string, rowId: string) {
  const deck = project.decks.find((d) => d.id === deckId);
  const rows = project.tables.find((t) => t.id === deck?.table)?.rows ?? [];
  return { deck: deck?.name ?? deckId, row: String(rows.findIndex((r) => r.id === rowId) + 1) };
}

function tableCell(project: Project, tableId: string, rowId: string, columnId: string) {
  const table = project.tables.find((t) => t.id === tableId);
  return {
    table: table?.name ?? tableId,
    row: String((table?.rows.findIndex((r) => r.id === rowId) ?? -1) + 1),
    column: table?.columns.find((c) => c.id === columnId)?.name ?? columnId,
  };
}

/** A diagnostic in plain words, with the resource that fixes it. */
export function describeProblem(project: Project, d: Diagnostic, t: Translate): Problem {
  switch (d.kind) {
    case "brokenReference":
      return {
        text: t(BROKEN[d.to.kind] ?? "problems.missingResource", {
          name: resourceName(project, d.from),
        }),
        target: d.from,
      };
    case "untranslated":
      return {
        text: t("problems.untranslated", {
          locale: d.locale,
          ...tableCell(project, d.table, d.row, d.column),
        }),
        target: { kind: "table", id: d.table },
      };
    case "nameClash":
      return {
        text: t("problems.nameClash", {
          name: d.name,
          table: resourceName(project, { kind: "table", id: d.table }),
        }),
        target: { kind: "variable", id: d.name },
      };
    case "badCount":
      return {
        text: t("problems.badCount", deckRow(project, d.deck, d.row)),
        target: { kind: "deck", id: d.deck },
      };
    case "unknownVariant":
      return {
        text: t("problems.unknownVariant", { ...deckRow(project, d.deck, d.row), value: d.value }),
        target: { kind: "deck", id: d.deck },
      };
    case "badBack": {
      const template: ResourceRef = { kind: "template", id: d.template };
      return {
        text: t("problems.badBack", {
          template: resourceName(project, template),
          back: resourceName(project, { kind: "template", id: d.back }),
          reason: t(`back.reason.${d.reason}`),
        }),
        target: template,
      };
    }
    case "badFilter":
      return {
        text: t("problems.badFilter", {
          deck: resourceName(project, { kind: "deck", id: d.deck }),
          message: d.message,
        }),
        target: { kind: "deck", id: d.deck },
      };
  }
}

const CARD_ISSUE_TEXT: Record<CardIssue["kind"], MessageKey> = {
  overflow: "problems.overflow",
  missingImage: "problems.missingImage",
};

/** A drawn card's problem in plain words; a click shows that card in its deck. */
export function describeCardIssue(project: Project, issue: CardIssue, t: Translate): Problem {
  const deck = resourceName(project, { kind: "deck", id: issue.deck });
  return {
    text: t(CARD_ISSUE_TEXT[issue.kind], { deck, card: issue.card, layer: issue.layer }),
    target: { kind: "deck", id: issue.deck },
    card: issue.card,
  };
}

/**
 * Problems found in the project, kept up to date; a click opens the place to
 * fix it. Cards are drawn to find overflow, so that part trails behind edits.
 */
export function useProblems(project: Project): Problem[] {
  const { t } = useI18n();
  const fonts = useFontsLoaded();
  const drawn = useDeferredValue(project);
  const found = useMemo(
    () => [
      ...projectDiagnostics(project).map((d) => describeProblem(project, d, t)),
      ...mechanicsProblems(project, t),
      ...shapeProblems(project, t),
      ...plyProblems(project, t),
    ],
    [project, t],
  );
  const cards = useMemo(
    () => cardIssues(drawn, fonts).map((issue) => describeCardIssue(drawn, issue, t)),
    [drawn, fonts, t],
  );
  return useMemo(() => [...found, ...cards], [found, cards]);
}
