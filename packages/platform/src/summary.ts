import type { Project } from "@ttb/core";
import type { ProjectSummary } from "./index";

export function summarize(p: Project): ProjectSummary {
  return {
    id: p.id,
    name: p.name,
    updatedAt: p.updatedAt,
    components: p.components.length,
    decks: p.decks.length,
  };
}

export const byRecent = (a: ProjectSummary, b: ProjectSummary) =>
  b.updatedAt.localeCompare(a.updatedAt);
