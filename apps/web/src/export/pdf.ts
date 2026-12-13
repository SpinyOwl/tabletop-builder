import {
  partsAssemblyPages,
  cutFiles,
  cutSheetSvg,
  flatPageSvg,
  imposeSheets,
  orientedPaper,
  printPages,
  sheetCuts,
  materialSet,
  printPieces,
  setMaterials,
  type AssemblyText,
  type ExportCard,
  type ExportSet,
  type ExtraPageSource,
  type Rasterizer,
  type Sheet,
  type WrittenFile,
} from "@ttb/export";
import { materialProfile, printsMaterial, type PrintProfile, type Size } from "@ttb/core";
import { toSvgString, type RenderContext, type SvgEl } from "@ttb/render-svg";

export interface PdfPage {
  svg: SvgEl;
  paper: Size;
}

const A4: Size = { width: 210, height: 297 };

const orientationOf = (paper: Size) => (paper.width > paper.height ? "landscape" : "portrait");

/** Pages drawn into one PDF by svg2pdf, each at its paper size in mm; loads jsPDF on first use. */
export async function pdfBytes(pages: readonly PdfPage[]): Promise<Uint8Array> {
  const [{ jsPDF }, { svg2pdf }] = await Promise.all([import("jspdf"), import("svg2pdf.js")]);
  const first = pages[0]?.paper ?? A4;
  const doc = new jsPDF({
    unit: "mm",
    format: [first.width, first.height],
    orientation: orientationOf(first),
    compress: true,
  });
  const parser = new DOMParser();
  for (const [i, page] of pages.entries()) {
    const { width, height } = page.paper;
    if (i > 0) doc.addPage([width, height], orientationOf(page.paper));
    const svg = parser.parseFromString(toSvgString(page.svg), "image/svg+xml").documentElement;
    await svg2pdf(svg, doc, { x: 0, y: 0, width, height });
  }
  return new Uint8Array(doc.output("arraybuffer"));
}

/** Pages after the sheets: the assembly sheet of cards with moving parts. */
const EXTRA_PAGES: readonly ExtraPageSource[] = [partsAssemblyPages];

/** The cut page that follows a front sheet, if the profile asks for it and the sheet has cut lines. */
function cutPage(sheet: Sheet, cards: readonly ExportCard[], profile: PrintProfile): PdfPage[] {
  if (!profile.cut.pdfPage) return [];
  const lines = sheetCuts(sheet, cards);
  return lines.length ? [{ svg: cutSheetSvg(lines, sheet.paper), paper: sheet.paper }] : [];
}

interface Draw {
  rasterize: Rasterizer;
  assemblyText?: AssemblyText | undefined;
}

/**
 * Print pieces of one language (see printPieces) laid out on sheets, backs
 * after fronts with duplex, cut pages if asked and, given `extras`, the extra
 * pages (assembly sheet) about those cards, as a PDF; plus the cut files of
 * each sheet (`<path>.cut.svg`/`.cut.dxf`) when the profile wants them.
 */
export async function printPdf(
  pieces: ExportSet,
  base: RenderContext,
  profile: PrintProfile,
  draw: Draw & { extras?: readonly ExportCard[] | undefined },
  path: string,
): Promise<{ bytes: Uint8Array; unfit: number; cutFiles: WrittenFile[] }> {
  const { cards } = pieces;
  const items = cards.map((c) => c.template);
  const { sheets, unfit } = imposeSheets(items, profile);
  const pages: PdfPage[] = [];
  for (const [pageIndex, page] of printPages(sheets, profile.duplex).entries()) {
    const options = { cropMarks: profile.cropMarks, pageIndex, ...draw };
    pages.push({ svg: await flatPageSvg(page, cards, base, options), paper: page.sheet.paper });
    if (page.side === "front") pages.push(...cutPage(page.sheet, cards, profile));
  }
  const paper = orientedPaper(profile);
  const input = { cards: draw.extras ?? [], locale: pieces.locale, paper, ctx: base };
  if (draw.extras)
    for (const source of EXTRA_PAGES) pages.push(...source(input).map((svg) => ({ svg, paper })));
  return {
    bytes: await pdfBytes(pages),
    unfit: unfit.length,
    cutFiles: profile.cut.files ? cutFiles(sheets, cards, path) : [],
  };
}

/**
 * One language's print as PDFs: one per material its pieces are cut from
 * (`<path>-board.pdf`…, each on that material's paper), or a single
 * `<path>.pdf` when everything is paper. Materials the profile leaves out
 * are skipped; the assembly sheet goes into the first PDF.
 */
export async function printPdfs(
  set: ExportSet,
  base: RenderContext,
  profile: PrintProfile,
  draw: Draw,
  path: string,
): Promise<{ files: WrittenFile[]; unfit: number }> {
  const pieces = printPieces(set);
  const all = setMaterials(pieces);
  const files: WrittenFile[] = [];
  let unfit = 0;
  for (const [i, material] of all.filter((m) => printsMaterial(profile, m)).entries()) {
    const own = all.length > 1 ? `${path}-${material}` : path;
    const extras = i === 0 ? pieces.cards : undefined;
    const pdf = await printPdf(
      materialSet(pieces, material),
      base,
      materialProfile(profile, material),
      { ...draw, extras },
      own,
    );
    files.push({ path: `${own}.pdf`, bytes: pdf.bytes }, ...pdf.cutFiles);
    unfit += pdf.unfit;
  }
  return { files, unfit };
}
