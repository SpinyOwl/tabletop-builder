import { useState } from "react";
import { Download } from "lucide-react";
import type { PrintProfile, Project } from "@ttb/core";
import type { ExportTarget } from "@ttb/export";
import type { ExportFormat } from "../export/runExport";
import { useI18n } from "../i18n/useI18n";
import { usePlatform } from "../platform/context";
import { Icon } from "../ui/Icon";
import { useExportRun, type RunState } from "./useExportRun";

const FORMATS: ExportFormat[] = ["pdf", "cards", "tts", "atlas"];

interface Props {
  project: Project;
  profile: PrintProfile;
  target: ExportTarget;
  /** Problems found before export: the project's and cards too large for the sheet. */
  problems: number;
}

function RunStatus({ state }: { state: RunState }) {
  const { t } = useI18n();
  if (state.kind === "idle") return null;
  if (state.kind === "running") return <span className="muted">{t("print.running")}</span>;
  if (state.kind === "failed") {
    return <span className="note-error">{t("print.failed", { message: state.message })}</span>;
  }
  const fonts = state.missingFonts.join(", ");
  const warn = fonts || state.htmlProblems > 0;
  return (
    <span className={warn ? "note-warn" : "muted"} role="status">
      {fonts ? t("print.missingFonts", { fonts }) : t("print.saved", { file: state.file })}
      {state.htmlProblems > 0 && ` ${t("print.htmlProblems", { n: state.htmlProblems })}`}
    </span>
  );
}

/** Format choice and the download button; asks first when the project has problems. */
export function ExportBar({ project, profile, target, problems }: Props) {
  const { t } = useI18n();
  const platform = usePlatform();
  const [format, setFormat] = useState<ExportFormat>("pdf");
  const { state, run } = useExportRun(project, profile, target);

  const download = async () => {
    if (
      problems > 0 &&
      !(await platform.dialogs.confirm(t("print.confirmProblems", { n: problems })))
    ) {
      return;
    }
    await run(format);
  };

  return (
    <div className="export-bar">
      <select
        aria-label={t("print.format")}
        value={format}
        onChange={(e) => setFormat(e.target.value as ExportFormat)}
      >
        {FORMATS.map((f) => (
          <option key={f} value={f}>
            {t(`print.format.${f}`)}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="btn primary"
        disabled={state.kind === "running"}
        onClick={() => void download()}
      >
        <Icon of={Download} size={14} />
        {t("print.download")}
      </button>
      <RunStatus state={state} />
    </div>
  );
}
