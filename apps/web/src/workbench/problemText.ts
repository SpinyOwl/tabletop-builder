import { useMemo } from "react";
import { projectDiagnostics, type Diagnostic, type Project, type ResourceRef } from "@ttb/core";
import type { I18n } from "../i18n/context";
import type { MessageKey } from "../i18n/messages";
import { useI18n } from "../i18n/useI18n";

type Translate = I18n["t"];

const BROKEN: Partial<Record<ResourceRef["kind"], MessageKey>> = {
  component: "problems.missingComponent",
  table: "problems.missingTable",
  asset: "problems.missingAsset",
};

/** Name a person sees for a resource; keyed resources are their own name. */
export function resourceName(project: Project, ref: ResourceRef): string {
  const lists = {
    component: project.components,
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
      };
    case "nameClash":
      return {
        text: t("problems.nameClash", {
          name: d.name,
          table: resourceName(project, { kind: "table", id: d.table }),
        }),
        target: { kind: "variable", id: d.name },
      };
  }
}

/** Problems found in the project, kept up to date; a click opens the place to fix it. */
export function useProblems(project: Project): Problem[] {
  const { t } = useI18n();
  return useMemo(
    () => projectDiagnostics(project).map((d) => describeProblem(project, d, t)),
    [project, t],
  );
}
