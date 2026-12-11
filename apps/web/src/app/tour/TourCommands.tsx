import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import { CircleHelp, GraduationCap } from "lucide-react";
import { useI18n } from "../../i18n/useI18n";
import { usePlatform } from "../../platform/context";
import { useProjectStore } from "../../state/context";
import { Dialog } from "../../ui/Dialog";
import { useRegisterCommands, type AppCommand } from "../commands";
import { MAIN_TOUR } from "./mainTour";
import { screenTourFor } from "./screenTours";
import { readTourProgress } from "./tourProgress";
import { useTour } from "./tourStore";
import { useStartMainTour } from "./useMainTour";

/** Help → «Guided tour», and «Resume tour (step N)» after the person stopped it. */
export function TourCommands() {
  const { t } = useI18n();
  const start = useStartMainTour();
  const active = useTour((s) => s.active);
  const { pathname } = useLocation();

  const commands = useMemo((): AppCommand[] => {
    const progress = readTourProgress(MAIN_TOUR.id);
    const stoppedAt = !active && progress?.state === "stopped" ? progress.step : undefined;
    const restart: AppCommand = {
      id: "help.tour",
      menu: "help",
      label: t("tour.start"),
      icon: GraduationCap,
      run: () => start(),
    };
    const screen = screenTourFor(pathname);
    const screenTour: AppCommand[] = screen
      ? [
          {
            id: "help.screenTour",
            menu: "help",
            label: t("tour.screen"),
            icon: CircleHelp,
            run: () => useTour.getState().start(screen),
          },
        ]
      : [];
    if (stoppedAt === undefined) return [...screenTour, restart];
    const resume: AppCommand = {
      id: "help.tourResume",
      menu: "help",
      label: t("tour.resume", { n: stoppedAt + 1 }),
      icon: GraduationCap,
      run: () => start(stoppedAt),
    };
    return [...screenTour, resume, restart];
  }, [t, start, active, pathname]);
  useRegisterCommands("tour", commands);

  return <KeepDemoDialog />;
}

/** At the end of the main tour: keep the demo project or delete it. */
function KeepDemoDialog() {
  const { t } = useI18n();
  const platform = usePlatform();
  const navigate = useNavigate();
  const store = useProjectStore();
  const finished = useTour((s) => s.finished);
  const dismiss = useTour((s) => s.dismissFinished);
  if (finished?.tourId !== MAIN_TOUR.id) return null;

  const remove = async () => {
    const id = finished.context.project;
    dismiss();
    if (!id) return;
    await navigate("/");
    // Flush the open demo's pending autosave first, so it can't write the project back.
    await store.getState().close();
    await platform.projects.remove(id);
  };
  return (
    <Dialog title={t("tour.finished.title")} onClose={dismiss}>
      <p>{t("tour.finished.text")}</p>
      <div className="actions">
        <button type="button" className="btn" onClick={() => void remove()}>
          {t("tour.finished.delete")}
        </button>
        <button type="button" className="btn primary" onClick={dismiss}>
          {t("tour.finished.keep")}
        </button>
      </div>
    </Dialog>
  );
}
