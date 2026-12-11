import { useCallback } from "react";
import { useNavigate } from "react-router";
import { createDemoProject, type Project } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { usePlatform } from "../../platform/context";
import { readSetting, writeSetting } from "../settings";
import { MAIN_TOUR, mainTourContext } from "./mainTour";
import { useTour } from "./tourStore";

/** The demo project the tour made last time, remembered so a restart doesn't make another. */
const DEMO_KEY = "tour.demo";

/** Starts the main tour over the demo project: the one it made before if it still exists, else a new one. */
export function useStartMainTour(): (from?: number) => Promise<void> {
  const platform = usePlatform();
  const navigate = useNavigate();
  const { t, locale } = useI18n();

  return useCallback(
    async (from = 0) => {
      const id = readSetting(DEMO_KEY);
      let demo: Project | undefined = id ? await platform.projects.load(id) : undefined;
      if (!demo) {
        demo = createDemoProject(t("library.demoName"), locale);
        await platform.projects.save(demo);
        writeSetting(DEMO_KEY, demo.id);
      }
      const context = mainTourContext(demo);
      // A step with no route of its own shows the page of the last step before it that has one.
      const page = MAIN_TOUR.steps
        .slice(0, from + 1)
        .findLast((step) => step.route?.(context) !== undefined);
      await navigate(page?.route?.(context) ?? `/p/${demo.id}`);
      useTour.getState().start(MAIN_TOUR, { from, context });
    },
    [platform, navigate, t, locale],
  );
}
