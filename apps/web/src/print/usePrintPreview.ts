import { useMemo } from "react";
import {
  materialProfile,
  printsMaterial,
  type PlyMaterial,
  type PrintProfile,
  type Project,
} from "@ttb/core";
import {
  imposeSheets,
  materialSet,
  planExport,
  printPages,
  printPieces,
  setMaterials,
  type ExportCard,
  type ExportTarget,
  type Page,
} from "@ttb/export";

export interface PrintPreview {
  pages: Page[];
  cards: ExportCard[];
  /** Cards larger than the printable area. */
  unfit: number;
  /** Materials the pieces are cut from (one PDF each), and the one shown. */
  materials: PlyMaterial[];
  material: PlyMaterial;
}

const today = () => new Date().toISOString().slice(0, 10);

/**
 * The pages a profile prints for a target in one language, as the PDF will
 * lay them out: layered cards as their layer pieces, cards with moving parts
 * as their base, then the parts. Only the pieces of one material show (the
 * asked one if it is printed, else the first), on that material's paper.
 */
export function usePrintPreview(
  project: Project,
  profile: PrintProfile,
  target: ExportTarget,
  locale: string,
  asked?: PlyMaterial,
): PrintPreview {
  return useMemo(() => {
    const plan = planExport(project, target, { ...profile, locales: [locale] }, today());
    const set = plan.sets[0];
    const pieces = set ? printPieces(set) : { locale, cards: [] };
    // Only the materials the PDF prints, so the preview never shows pages it leaves out.
    const materials = setMaterials(pieces).filter((m) => printsMaterial(profile, m));
    const material = asked && materials.includes(asked) ? asked : (materials[0] ?? "paper");
    const own = materialProfile(profile, material);
    const cards = materials.length ? materialSet(pieces, material).cards : [];
    const { sheets, unfit } = imposeSheets(
      cards.map((c) => c.template),
      own,
    );
    return {
      pages: printPages(sheets, own.duplex),
      cards,
      unfit: unfit.length,
      materials,
      material,
    };
  }, [project, profile, target, locale, asked]);
}
