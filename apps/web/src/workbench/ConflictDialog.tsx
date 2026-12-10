import { useI18n } from "../i18n/useI18n";
import type { ConflictChoice } from "../state/folderReload";
import { Dialog } from "../ui/Dialog";

interface Props {
  paths: string[];
  onChoose(choice: ConflictChoice): void;
  onClose(): void;
}

/** A file changed on disk while the editor still had unwritten edits to it: whose version wins. */
export function ConflictDialog({ paths, onChoose, onClose }: Props) {
  const { t } = useI18n();
  return (
    <Dialog title={t("watch.conflictTitle")} onClose={onClose}>
      <div className="form">
        <p>{t("watch.conflictText")}</p>
        <ul className="conflict-paths">
          {paths.map((path) => (
            <li key={path}>
              <code>{path}</code>
            </li>
          ))}
        </ul>
        <p className="muted">{t("watch.conflictHint")}</p>
        <div className="actions">
          <button type="button" className="btn" onClick={() => onChoose("mine")}>
            {t("watch.keepMine")}
          </button>
          <button type="button" className="btn" onClick={() => onChoose("copy")}>
            {t("watch.saveCopy")}
          </button>
          <button type="button" className="btn primary" onClick={() => onChoose("disk")}>
            {t("watch.takeDisk")}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
