import {
  hasHtml,
  type Component,
  type DeckProblem,
  type PrintProfile,
  type Project,
} from "@ttb/core";
import {
  atlasFiles,
  bundleFiles,
  cardImageFiles,
  fontQueries,
  planExport,
  ttsFiles,
  type AssemblyText,
  type Download,
  type ExportCard,
  type ExportSet,
  type ExportTarget,
  type WrittenFile,
} from "@ttb/export";
import type { RenderContext } from "@ttb/render-svg";
import { assetDataUrls } from "./assetUrls";
import { exportContext } from "./exportContext";
import { loadFontLibrary, type FontSources } from "./fontLibrary";
import { drawHtmlBlocks, htmlFontQueries } from "./htmlBlocks";
import type { HtmlBlockIssue } from "@ttb/render-html";
import { printPdf } from "./pdf";
import { canvasRasterizer, writeFiles } from "./rasterize";

export type ExportFormat = "pdf" | "cards" | "tts" | "atlas";

export interface ExportJob {
  project: Project;
  target: ExportTarget;
  profile: PrintProfile;
  format: ExportFormat;
  /** File name without extension; a ZIP of several files takes it too. */
  stem: string;
  date: string;
  /** Words on the assembly page of a tiled board, in the app's language. */
  assemblyText?: AssemblyText;
}

export interface ExportResult {
  download: Download | undefined;
  problems: DeckProblem[];
  /** Font families with no file: their text stays text. */
  missingFonts: string[];
  /** Cards larger than the printable area, left out of the PDF. */
  unfit: number;
  /** Problems of HTML blocks: removed tags, missing files, overflowing text. */
  htmlIssues: HtmlBlockIssue[];
}

function drawnComponents(sets: readonly ExportSet[]): Component[] {
  const cards: ExportCard[] = sets.flatMap((s) => s.cards);
  return [
    ...new Set(cards.flatMap((c) => (c.back ? [c.component, c.back.component] : [c.component]))),
  ];
}

async function setFiles(
  job: ExportJob,
  set: ExportSet,
  base: RenderContext,
  dir: string,
): Promise<{ files: WrittenFile[]; unfit: number }> {
  const { profile, stem } = job;
  if (job.format === "pdf") {
    const path = `${dir}${stem}`;
    const draw = { rasterize: canvasRasterizer(profile.dpi), assemblyText: job.assemblyText };
    const pdf = await printPdf(set, base, profile, draw, path);
    return {
      files: [{ path: `${path}.pdf`, bytes: pdf.bytes }, ...pdf.cutFiles],
      unfit: pdf.unfit,
    };
  }
  const files =
    job.format === "cards"
      ? cardImageFiles(set, base, profile.dpi, dir)
      : (job.format === "tts" ? ttsFiles : atlasFiles)(set, base, profile.dpi, `${dir}${stem}`);
  return { files: await writeFiles(files), unfit: 0 };
}

/** Plans, draws and packs one export: a PDF, PNGs, TTS sheets or an atlas per language. */
export async function runExport(job: ExportJob, sources: FontSources): Promise<ExportResult> {
  const { project, profile } = job;
  const plan = planExport(project, job.target, profile, job.date);
  const components = drawnComponents(plan.sets);
  const html = hasHtml(components);
  const queries = [...fontQueries(components), ...(html ? htmlFontQueries(project) : [])];
  const fonts = await loadFontLibrary(project, queries, sources);
  const images = await assetDataUrls(project, sources.assets);
  const target = job.format === "pdf" ? "print" : "digital";
  let base = exportContext(project, profile, fonts.library, images, target);
  const blocks = html ? await drawHtmlBlocks(project, plan.sets, base, fonts.files) : undefined;
  if (blocks) base = { ...base, htmlBlock: blocks.lookup };
  const written: WrittenFile[] = [];
  let unfit = 0;
  for (const set of plan.sets) {
    const dir = plan.sets.length > 1 ? `${set.locale}/` : "";
    const out = await setFiles(job, set, base, dir);
    written.push(...out.files);
    unfit += out.unfit;
  }
  return {
    download: bundleFiles(written, job.stem),
    problems: plan.problems,
    missingFonts: fonts.missing,
    unfit,
    htmlIssues: blocks?.issues ?? [],
  };
}
