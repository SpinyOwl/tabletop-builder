import { useI18n } from "../i18n/useI18n";
import { Dialog } from "../ui/Dialog";

/** Help → About: the app's name, version and build. */
export function AboutDialog({ onClose }: { onClose(): void }) {
  const { t } = useI18n();
  return (
    <Dialog title={t("menu.about")} onClose={onClose}>
      <div className="form">
        <p>
          <strong>{t("app.title")}</strong> {__APP_VERSION__} ({__COMMIT__})
        </p>
        <p className="muted">{t("app.tagline")}</p>
        <div className="actions">
          <button type="button" className="btn primary" onClick={onClose}>
            {t("app.ok")}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
