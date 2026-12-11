import { shownLocale, stepLocale, type Project } from "@ttb/core";
import { useHotkeys } from "../keymap/useHotkeys";
import { usePreviewLocale } from "../state/previewLocale";

/** Alt+L / Alt+Shift+L step through the project's languages in every tab. */
export function useLocaleHotkeys(project: Project) {
  const { chosen, choose } = usePreviewLocale();
  const step = (by: 1 | -1) => choose(stepLocale(project, shownLocale(project, chosen), by));
  useHotkeys(
    { "lang.next": () => step(1), "lang.previous": () => step(-1) },
    { enabled: project.locales.length > 1 },
  );
}
