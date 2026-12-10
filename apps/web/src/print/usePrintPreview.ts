import { useMemo } from "react";
import type { PrintProfile, Project } from "@ttb/core";
import {
  imposeSheets,
  planExport,
  printPages,
  type ExportCard,
  type ExportTarget,
  type Page,
  withParts,
} from "@ttb/export";

export interface PrintPreview {
  pages: Page[];
  cards: ExportCard[];
  /** Cards larger than the printable area. */
  unfit: number;
}

const today = () => new Date().toISOString().slice(0, 10);

/**
 * The pages a profile prints for a target in one language, as the PDF will
 * lay them out: cards with moving parts as their base, then the parts.
 */
export function usePrintPreview(
  project: Project,
  profile: PrintProfile,
  target: ExportTarget,
  locale: string,
): PrintPreview {
  return useMemo(() => {
    const plan = planExport(project, target, { ...profile, locales: [locale] }, today());
    const set = plan.sets[0];
    const cards = set ? withParts(set).cards : [];
    const sizes = cards.map((c) => ({ width: c.component.width, height: c.component.height }));
    const { sheets, unfit } = imposeSheets(sizes, profile);
    return { pages: printPages(sheets, profile.duplex), cards, unfit: unfit.length };
  }, [project, profile, target, locale]);
}
