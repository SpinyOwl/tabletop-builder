import { useState } from "react";
import { safeFileName, type PrintProfile, type Project } from "@ttb/core";
import type { ExportTarget } from "@ttb/export";
import { usePlatform } from "../platform/context";
import type { ExportFormat } from "../export/runExport";
import { useI18n } from "../i18n/useI18n";
import { assemblyText } from "./pageText";

export type RunState =
  | { kind: "idle" }
  | { kind: "running" }
  | { kind: "done"; file: string; missingFonts: string[]; htmlProblems: number }
  | { kind: "failed"; message: string };

/** File name of an export: the deck's, component's or project's name. */
export function exportStem(project: Project, target: ExportTarget): string {
  const list = target.kind === "deck" ? project.decks : project.components;
  const name =
    target.kind === "project" ? project.name : list.find((x) => x.id === target.id)?.name;
  return safeFileName(name ?? project.name, "export");
}

/**
 * Runs an export and saves its file. The export code (fonts, PDF writer)
 * loads on the first run, so the editor never pays for it.
 */
export function useExportRun(project: Project, profile: PrintProfile, target: ExportTarget) {
  const platform = usePlatform();
  const { t } = useI18n();
  const [state, setState] = useState<RunState>({ kind: "idle" });

  const run = async (format: ExportFormat) => {
    setState({ kind: "running" });
    try {
      const { runExport } = await import("../export/runExport");
      const job = {
        project,
        target,
        profile,
        format,
        stem: exportStem(project, target),
        date: new Date().toISOString().slice(0, 10),
        assemblyText: assemblyText(t),
      };
      const result = await runExport(job, platform.assets);
      const file = result.download;
      if (file) await platform.files.saveAs(file.name, file.bytes, file.mime);
      setState({
        kind: "done",
        file: file?.name ?? "",
        missingFonts: result.missingFonts,
        htmlProblems: result.htmlIssues.length,
      });
    } catch (error) {
      setState({ kind: "failed", message: error instanceof Error ? error.message : String(error) });
    }
  };

  return { state, run };
}
