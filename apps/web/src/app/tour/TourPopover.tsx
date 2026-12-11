import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { X } from "lucide-react";
import { useI18n } from "../../i18n/useI18n";
import { useHotkeyLabels } from "../../keymap/useHotkeyLabel";
import { Icon } from "../../ui/Icon";
import { placePopover, type Box, type Placement } from "./placement";
import type { TourStep } from "./types";

interface Props {
  step: TourStep;
  index: number;
  total: number;
  box: Box | null;
  onBack(): void;
  onNext(): void;
  onStop(): void;
}

/** The step's key placeholders filled with each action's current key. */
function useStepKeys(step: TourStep): Record<string, string> {
  const label = useHotkeyLabels();
  return Object.fromEntries(
    Object.entries(step.keys ?? {}).map(([name, id]) => [name, label(id) ?? "—"]),
  );
}

function viewport() {
  return { width: window.innerWidth, height: window.innerHeight };
}

function stylePlacement(placement: Placement | null): CSSProperties {
  if (!placement) return { visibility: "hidden" };
  return placement.kind === "docked" ? {} : { left: placement.left, top: placement.top };
}

/** The step's card: title, text, progress and the buttons to move on. */
export function TourPopover({ step, index, total, box, onBack, onNext, onStop }: Props) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const keys = useStepKeys(step);
  const tryIt = step.advanceOnRoute !== undefined;
  const last = index === total - 1;

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const size = { width: element.offsetWidth, height: element.offsetHeight };
    setPlacement(placePopover(box, step.side ?? "bottom", size, viewport()));
  }, [box, step]);

  useLayoutEffect(() => {
    ref.current?.querySelector<HTMLElement>(".tour-primary")?.focus();
  }, [step]);

  return (
    <div
      ref={ref}
      className={placement?.kind === "docked" ? "tour-popover docked" : "tour-popover"}
      style={stylePlacement(placement)}
      role="dialog"
      aria-labelledby="tour-title"
      aria-describedby="tour-text"
    >
      <button
        type="button"
        className="icon-btn tour-close"
        aria-label={t("tour.close")}
        title={t("tour.close")}
        onClick={onStop}
      >
        <Icon of={X} size={14} />
      </button>
      <h2 id="tour-title">{t(step.title)}</h2>
      <p id="tour-text" aria-live="polite">
        {t(step.text, keys)}
      </p>
      <div className="tour-actions">
        <span className="tour-count">{t("tour.count", { n: index + 1, total })}</span>
        {index > 0 && (
          <button type="button" className="btn" onClick={onBack}>
            {t("common.back")}
          </button>
        )}
        <button
          type="button"
          className={tryIt ? "btn tour-primary" : "btn primary tour-primary"}
          onClick={onNext}
        >
          {t(tryIt ? "tour.skipStep" : last ? "tour.done" : "tour.next")}
        </button>
      </div>
    </div>
  );
}
