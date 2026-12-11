import { useLocation } from "react-router";
import { CircleHelp } from "lucide-react";
import { useI18n } from "../../i18n/useI18n";
import { Icon } from "../../ui/Icon";
import { screenTourFor } from "./screenTours";
import { useTour } from "./tourStore";

/** «?» in the view bar, always in place: a short tour of the open screen. */
export function ScreenTourButton() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const running = useTour((s) => s.active !== null);
  const tour = screenTourFor(pathname);
  return (
    <button
      type="button"
      className="wb-viewbar-help"
      title={t("tour.screen")}
      aria-label={t("tour.screen")}
      disabled={running || !tour}
      onClick={() => tour && useTour.getState().start(tour)}
    >
      <Icon of={CircleHelp} size={18} />
    </button>
  );
}
