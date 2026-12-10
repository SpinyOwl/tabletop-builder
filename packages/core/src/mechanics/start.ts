import { fillTemplate } from "../data/bindings";
import type { CardScope } from "../data/cardFields";
import type { Joint } from "../model/component";
import { snapValue } from "./joints";

/**
 * A joint's start value on a card: its number, or its template filled from
 * the card's row ("{{Health}}"). Undefined when the text is not a number.
 */
export function startValue(joint: Joint, scope?: CardScope): number | undefined {
  const { start } = joint;
  if (start === undefined) return 0;
  if (typeof start === "number") return snapValue(joint, start);
  const text = scope ? fillTemplate(start, scope) : start;
  const value = Number(text.trim());
  return text.trim() !== "" && Number.isFinite(value) ? snapValue(joint, value) : undefined;
}

/** Start value of every joint of a component, 0 where it can't be read. */
export function startValues(joints: readonly Joint[], scope?: CardScope): Record<string, number> {
  return Object.fromEntries(joints.map((j) => [j.id, startValue(j, scope) ?? 0]));
}
