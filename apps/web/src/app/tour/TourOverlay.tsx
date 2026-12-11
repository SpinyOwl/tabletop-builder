import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { menuCommands, useCommands } from "../commands";
import { TourBackdrop } from "./TourBackdrop";
import { TourPopover } from "./TourPopover";
import { useTour } from "./tourStore";
import { useTargetBox } from "./useTargetBox";
import type { TourContext, TourStep } from "./types";

/** Opens the step's route, if it has one and another page is open; passes over a step with no way there. */
function useStepRoute(step: TourStep | undefined, context: TourContext, pass: () => void) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    if (!step?.route) return;
    const route = step.route(context);
    if (route === undefined) pass();
    else if (route !== pathname) void navigate(route);
    // Only a new step navigates: a "try it" step lets the person move on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, context, navigate, pass]);
}

/** Moves a "try it" step on once the person reached the page it asks for. */
function useAdvanceOnRoute(step: TourStep | undefined, next: () => void) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (step?.advanceOnRoute?.test(pathname)) next();
  }, [step, pathname, next]);
}

/** → and ← move between steps, Esc stops; the app under the tour doesn't see them. */
function useTourKeys(step: TourStep | undefined) {
  const { next, back, stop } = useTour.getState();
  useEffect(() => {
    if (!step) return;
    const tryIt = step.advanceOnRoute !== undefined;
    const actions: Record<string, (() => void) | undefined> = {
      Escape: stop,
      ArrowLeft: tryIt ? undefined : back,
      ArrowRight: tryIt ? undefined : next,
    };
    const onKey = (e: KeyboardEvent) => {
      const run = actions[e.key];
      if (!run) return;
      e.preventDefault();
      e.stopPropagation();
      run();
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [step, next, back, stop]);
}

const NO_CONTEXT: TourContext = {};

/** Runs the app command with this id, if some part of the app offers it now. */
function runCommand(id: string) {
  void menuCommands(useCommands.getState().sources)
    .find((c) => c.id === id)
    ?.run();
}

/** The running tour, drawn over the whole app; nothing when no tour runs. */
export function TourOverlay() {
  const active = useTour((s) => s.active);
  const { next, back, stop, pass } = useTour.getState();
  const step = active?.tour.steps[active.index];
  const reveal = step?.reveal;
  const target = useTargetBox(
    step?.target,
    `${active?.tour.id}:${active?.index}`,
    reveal ? () => runCommand(reveal) : undefined,
  );

  useStepRoute(step, active?.context ?? NO_CONTEXT, pass);
  useAdvanceOnRoute(step, next);
  useTourKeys(step);
  useEffect(() => {
    if (target.status === "missing") pass();
  }, [target, pass]);

  if (!active || !step || target.status === "waiting" || target.status === "missing") return null;
  const box = target.status === "found" ? target.box : null;
  return (
    <div className="tour" data-testid="tour">
      <TourBackdrop box={box} passThrough={step.advanceOnRoute !== undefined} />
      <TourPopover
        step={step}
        index={active.index}
        total={active.tour.steps.length}
        box={box}
        onBack={back}
        onNext={next}
        onStop={stop}
      />
    </div>
  );
}
