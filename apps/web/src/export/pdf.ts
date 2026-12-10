import {
  flatPageSvg,
  imposeSheets,
  printPages,
    const options = { cropMarks: profile.cropMarks, pageIndex, ...draw };
    pages.push({ svg: await flatPageSvg(page, cards, base, options), paper: page.sheet.paper });
  type ExportSet,
  type Rasterizer,
} from "@ttb/export";
import type { PrintProfile, Size } from "@ttb/core";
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

/** One language's cards (moving parts printed apart) laid out on sheets, backs after fronts with duplex, as a PDF. */
export async function printPdf(
  set: ExportSet,
  base: RenderContext,
  profile: PrintProfile,
  draw: { rasterize: Rasterizer; assemblyText?: AssemblyText | undefined },
): Promise<{ bytes: Uint8Array; unfit: number }> {
  const { cards } = withParts(set);
  const sizes = cards.map((c) => ({ width: c.component.width, height: c.component.height }));
  const { sheets, unfit } = imposeSheets(sizes, profile);
  const pages: PdfPage[] = [];
  for (const [pageIndex, page] of printPages(sheets, profile.duplex).entries()) {
<<<<<<< HEAD
    const options = { cropMarks: profile.cropMarks, pageIndex, rasterize };
    pages.push({ svg: await flatPageSvg(page, cards, base, options), paper: page.sheet.paper });
=======
    const options = { cropMarks: profile.cropMarks, pageIndex, ...draw };
    pages.push({ svg: await flatPageSvg(page, set.cards, base, options), paper: page.sheet.paper });
>>>>>>> feat/play-entry
  }
  return { bytes: await pdfBytes(pages), unfit: unfit.length };
}
