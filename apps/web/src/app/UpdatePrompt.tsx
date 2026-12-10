import { useRegisterSW } from "virtual:pwa-register/react";
import { useI18n } from "../i18n/useI18n";

/**
 * Registers the offline service worker. Says once when the app is ready to
 * work offline, and asks before switching to a newly deployed version.
 */
export function UpdatePrompt() {
  const { t } = useI18n();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  if (needRefresh) {
    return (
      <div className="toast" role="status">
        {t("app.updateReady")}
        <button type="button" className="toast-action" onClick={() => void updateServiceWorker()}>
          {t("app.update")}
        </button>
        <button type="button" className="toast-action" onClick={() => setNeedRefresh(false)}>
          {t("app.later")}
        </button>
      </div>
    );
  }
  if (offlineReady) {
    return (
      <div className="toast" role="status">
        {t("app.offlineReady")}
        <button type="button" className="toast-action" onClick={() => setOfflineReady(false)}>
          {t("app.ok")}
        </button>
      </div>
    );
  }
  return null;
}
