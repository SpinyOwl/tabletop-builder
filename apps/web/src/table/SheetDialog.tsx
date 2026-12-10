import { useState } from "react";
import { useI18n } from "../i18n/useI18n";
import { Dialog } from "../ui/Dialog";
import type { SheetProblem } from "./sheetFetch";

interface Props {
  busy: boolean;
  problem: SheetProblem | null;
  onLink(url: string): void;
  onClose(): void;
}

/** Asks for a Google Sheet link; the table then follows the sheet. */
export function SheetDialog({ busy, problem, onLink, onClose }: Props) {
  const { t } = useI18n();
  const [url, setUrl] = useState("");
  return (
    <Dialog title={t("sheet.title")} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          onLink(url);
        }}
      >
        <p className="muted">{t("sheet.hint")}</p>
        <label className="field">
          <span>{t("sheet.link")}</span>
          <input
            type="url"
            required
            value={url}
            placeholder="https://docs.google.com/spreadsheets/…"
            onChange={(e) => setUrl(e.target.value)}
          />
        </label>
        {problem && (
          <p className="dialog-error" role="alert">
            {t(`sheet.problem.${problem}`)}
          </p>
        )}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button type="submit" className="btn primary" disabled={busy}>
            {t("sheet.connect")}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
