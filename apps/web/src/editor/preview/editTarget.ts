import type { NodePatch, Project } from "@ttb/core";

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
