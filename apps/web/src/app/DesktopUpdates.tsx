import { useCallback, useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import type { AppUpdates, AvailableUpdate } from "@ttb/platform";
import { useI18n } from "../i18n/useI18n";
import { Toast } from "../ui/Toast";
import { useRegisterCommands, type AppCommand } from "./commands";

/**
 * Looks for a new release quietly at start and from Help → Check for updates;
 * asks before downloading it and restarting.
 */
export function DesktopUpdates({ updates }: { updates: AppUpdates }) {
  const { t } = useI18n();
  const [found, setFound] = useState<AvailableUpdate | null>(null);
  const [installing, setInstalling] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    let live = true;
    // Offline or no release yet: say nothing at start.
    updates.check().then(
      (update) => live && setFound(update),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [updates]);

  const commands = useMemo(
    (): AppCommand[] => [
      {
        id: "help.checkUpdates",
        menu: "help",
        label: t("update.check"),
        icon: Download,
        run: async () => {
          try {
            const update = await updates.check();
            if (update) setFound(update);
            else setToast(t("update.latest", { version: __APP_VERSION__ }));
          } catch (e) {
            setToast(t("update.failed", { error: (e as Error).message }));
          }
        },
      },
    ],
    [t, updates],
  );
  useRegisterCommands("updates", commands);

  const install = async (update: AvailableUpdate) => {
    setInstalling(true);
    try {
      await update.install();
    } catch (e) {
      setInstalling(false);
      setFound(null);
      setToast(t("update.failed", { error: (e as Error).message }));
    }
  };

  if (found) {
    return (
      <div className="toast" role="status">
        {t(installing ? "update.installing" : "update.available", { version: found.version })}
        {!installing && (
          <>
            <button type="button" className="toast-action" onClick={() => void install(found)}>
              {t("update.install")}
            </button>
            <button type="button" className="toast-action" onClick={() => setFound(null)}>
              {t("app.later")}
            </button>
          </>
        )}
      </div>
    );
  }
  return toast ? <Toast message={toast} onDone={clearToast} /> : null;
}
