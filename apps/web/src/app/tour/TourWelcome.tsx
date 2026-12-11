import { useState } from "react";
import { useI18n } from "../../i18n/useI18n";
import { Dialog } from "../../ui/Dialog";
import { MAIN_TOUR } from "./mainTour";
import { readTourProgress, writeTourProgress } from "./tourProgress";
import { useStartMainTour } from "./useMainTour";

/**
 * The first-launch card over the library: start the tour or skip it for good.
 * Shown only to someone with no projects who never saw the tour.
 */
export function TourWelcome({ hasProjects }: { hasProjects: boolean }) {
  const { t } = useI18n();
  const start = useStartMainTour();
  const [open, setOpen] = useState(() => readTourProgress(MAIN_TOUR.id) === undefined);
  if (!open || hasProjects) return null;

  const skip = () => {
    writeTourProgress(MAIN_TOUR.id, { state: "skipped" });
    setOpen(false);
  };
  const begin = () => {
    setOpen(false);
    void start();
  };
  return (
    <Dialog title={t("tour.welcome.title")} onClose={skip}>
      <p>{t("tour.welcome.text")}</p>
      <div className="actions">
        <button type="button" className="btn" onClick={skip}>
          {t("tour.welcome.skip")}
        </button>
        <button type="button" className="btn primary" onClick={begin}>
          {t("tour.welcome.start")}
        </button>
      </div>
    </Dialog>
  );
}
