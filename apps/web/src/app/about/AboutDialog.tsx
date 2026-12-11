import { useState } from "react";
import { useI18n } from "../../i18n/useI18n";
import { Dialog } from "../../ui/Dialog";
import { APP_LICENSE, COPYRIGHT } from "./licenses";
import { LicensesView } from "./LicensesView";

function AboutView({ onLicenses, onClose }: { onLicenses(): void; onClose(): void }) {
  const { t } = useI18n();
  return (
    <div className="form">
      <p>
        <strong>{t("app.title")}</strong> {__APP_VERSION__} ({__COMMIT__})
      </p>
      <p className="muted">{t("app.tagline")}</p>
      <p>
        {COPYRIGHT}. {t("about.license", { license: APP_LICENSE })}
      </p>
      <p>{t("about.yourWork")}</p>
      <div className="actions">
        <button type="button" className="btn" onClick={onLicenses}>
          {t("licenses.title")}
        </button>
        <button type="button" className="btn primary" onClick={onClose}>
          {t("app.ok")}
        </button>
      </div>
    </div>
  );
}

/** Help → About: the app's name, version, copyright and licenses. */
export function AboutDialog({ onClose }: { onClose(): void }) {
  const { t } = useI18n();
  const [showLicenses, setShowLicenses] = useState(false);
  if (!showLicenses) {
    return (
      <Dialog title={t("menu.about")} onClose={onClose}>
        <AboutView onLicenses={() => setShowLicenses(true)} onClose={onClose} />
      </Dialog>
    );
  }
  return (
    <Dialog title={t("licenses.title")} onClose={onClose} wide>
      <div className="form">
        <LicensesView />
        <div className="actions">
          <button type="button" className="btn" onClick={() => setShowLicenses(false)}>
            {t("common.back")}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
