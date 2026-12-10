import { clampValue, snapValue, startValue, type CardScope, type Joint } from "@ttb/core";

/** Joint values of one card in Play, by joint id. */
export type PlayValues = Record<string, number>;

const PREFIX = "ttb.play.";

/** Address of Play for a component, on a given row's card if any. */
export function playPath(projectId: string, componentId: string, rowId?: string): string {
  const row = rowId ? `?row=${encodeURIComponent(rowId)}` : "";
  return `/p/${projectId}/play/${componentId}${row}`;
}

/** Storage key of a card's Play state: per project, component and row (or the bare template). */
export function playKey(projectId: string, componentId: string, rowId?: string): string {
  return `${PREFIX}${projectId}.${componentId}.${rowId ?? "template"}`;
}

/** Each joint at its start on the card ({{Health}} filled from the row). */
export function startPlayValues(joints: readonly Joint[], scope?: CardScope): PlayValues {
  return Object.fromEntries(joints.map((j) => [j.id, startValue(j, scope) ?? 0]));
}

/** Saved values of the joints that still exist, in range; the rest at their start. */
export function loadPlayValues(
  storage: Pick<Storage, "getItem">,
  key: string,
  joints: readonly Joint[],
  start: PlayValues,
): PlayValues {
  let saved: unknown;
  try {
    saved = JSON.parse(storage.getItem(key) ?? "null");
  } catch {
    saved = null;
  }
  const record = saved && typeof saved === "object" ? (saved as Record<string, unknown>) : {};
  return Object.fromEntries(
    joints.map((j) => {
      const v = record[j.id];
      return [j.id, typeof v === "number" ? clampValue(j, v) : (start[j.id] ?? 0)];
    }),
  );
}

export function savePlayValues(
  storage: Pick<Storage, "setItem" | "removeItem">,
  key: string,
  values: PlayValues | undefined,
): void {
  if (values) storage.setItem(key, JSON.stringify(values));
  else storage.removeItem(key);
}

/** One step forward (+1) or back (-1), snapped to the joint's detents. */
export function stepJoint(joint: Joint, value: number, delta: number): number {
  return snapValue(joint, Math.round(value) + delta);
}

/** The joint that moves the part a node belongs to, walking from the hit node outwards. */
export function jointAt(
  parts: readonly { id: string; nodes: string[] }[],
  joints: readonly Joint[],
  chain: readonly string[],
): Joint | undefined {
  for (const id of chain) {
    const part = parts.find((p) => p.nodes.includes(id));
    const joint = part && joints.find((j) => j.part === part.id);
    if (joint) return joint;
  }
  return undefined;
}
