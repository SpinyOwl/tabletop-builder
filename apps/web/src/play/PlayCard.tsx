import { useMemo, useRef, type PointerEvent as RPointerEvent, type WheelEvent } from "react";
import { snapValue, valueFromDrag, type Component, type Joint, type Point } from "@ttb/core";
import { renderComponentSvg, type RenderContext } from "@ttb/render-svg";
import { toReact } from "../editor/toReact";
import { jointAt, stepJoint, type PlayValues } from "./playState";

interface Props {
  component: Component;
  ctx: RenderContext;
  values: PlayValues;
  onChange(id: string, value: number): void;
  /** The joint that arrows, the wheel and drags move when the pointer is over no part. */
  active: Joint | undefined;
  onActive(joint: Joint): void;
}

interface Drag {
  joint: Joint;
  from: Point;
  value: number;
}

/** Node ids from the element under the pointer up to the card root. */
function hitChain(target: EventTarget | null): string[] {
  const chain: string[] = [];
  let el = target instanceof Element ? target.closest("[data-node-id]") : null;
  while (el) {
    chain.push(el.getAttribute("data-node-id")!);
    el = el.parentElement?.closest("[data-node-id]") ?? null;
  }
  return chain;
}

/** The card with its parts at their values: drag or scroll a part to move it. */
export function PlayCard({ component, ctx, values, onChange, active, onActive }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const svg = useMemo(
    () =>
      renderComponentSvg(
        component,
        "face",
        {
          ...ctx,
          target: "digital",
          mechanics: { kind: "assembled", values },
        },
        { bleed: false },
      ),
    [component, ctx, values],
  );

  /** Pointer in card mm. */
  const cardPoint = (e: { clientX: number; clientY: number }): Point => {
    const el = wrap.current?.querySelector("svg");
    const m = el?.getScreenCTM()?.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return { x: p.x, y: p.y };
  };
  const jointUnder = (target: EventTarget | null) =>
    jointAt(component.parts, component.joints, hitChain(target));

  const down = (e: RPointerEvent<HTMLDivElement>) => {
    // A dial under a cover can be turned from anywhere on the card.
    const joint = jointUnder(e.target) ?? active;
    if (!joint) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    onActive(joint);
    drag.current = { joint, from: cardPoint(e), value: values[joint.id] ?? 0 };
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const at = cardPoint(e);
    const value = valueFromDrag(d.joint, d.value, d.from, at);
    // Follow the pointer from here, so a dial can turn past half a turn.
    drag.current = { ...d, from: at, value };
    onChange(d.joint.id, value);
  };
  const up = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    onChange(d.joint.id, snapValue(d.joint, d.value));
  };
  const wheel = (e: WheelEvent<HTMLDivElement>) => {
    const joint = jointUnder(e.target) ?? active;
    if (!joint || e.deltaY === 0) return;
    onActive(joint);
    onChange(joint.id, stepJoint(joint, values[joint.id] ?? 0, e.deltaY > 0 ? -1 : 1));
  };

  return (
    <div
      ref={wrap}
      className="play-card"
      data-testid="play-card"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onWheel={wheel}
    >
      {toReact(svg)}
    </div>
  );
}
