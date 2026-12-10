import { ADDED, DELETED, type NodePatch, type Project } from "@ttb/core";

export type Recipe = (draft: Project) => void;

/**
 * Where editor changes go: the component itself, or its differences from a
 * base (a deck card's overrides, a variant's patches) while `active`.
 */
export interface EditTarget {
  active: boolean;
  update(recipe: Recipe): void;
  /** Drops the stored differences of one node. */
  reset(nodeId: string): void;
  /** Stored differences by node id. */
  overrides: Readonly<Record<string, NodePatch>>;
}

/** True when the layer exists only in this variant or card, not in the base. */
export const isAddedHere = (target: EditTarget, id: string) =>
  target.active && target.overrides[id]?.[ADDED] !== undefined;

/** Base layers removed in this variant or card. */
export const deletedHere = (target: EditTarget): string[] =>
  target.active
    ? Object.entries(target.overrides)
        .filter(([, patch]) => patch[DELETED] === true)
        .map(([id]) => id)
    : [];
