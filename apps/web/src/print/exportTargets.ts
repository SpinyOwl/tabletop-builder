import type { Project } from "@ttb/core";
import type { ExportTarget } from "@ttb/export";

/** A target as a select value: "project", "deck:<id>" or "component:<id>". */
export function targetValue(target: ExportTarget): string {
  return target.kind === "project" ? "project" : `${target.kind}:${target.id}`;
}

/** The target a select value names; the whole project when it names nothing that exists. */
export function parseTarget(project: Project, value: string | null): ExportTarget {
  const [kind, id = ""] = (value ?? "").split(":");
  if (kind === "deck" && project.decks.some((d) => d.id === id)) return { kind, id };
  if (kind === "component" && project.components.some((c) => c.id === id)) return { kind, id };
  return { kind: "project" };
}

/** Decks, then card components, then the whole project, as select options. */
export function targetOptions(project: Project, wholeProject: string) {
  return [
    ...project.decks.map((d) => ({
      value: targetValue({ kind: "deck", id: d.id }),
      label: d.name,
    })),
    ...project.components
      .filter((c) => c.kind === "card" && !c.extends)
      .map((c) => ({ value: targetValue({ kind: "component", id: c.id }), label: c.name })),
    { value: "project", label: wholeProject },
  ];
}

/** First choice when none is made: the first deck, else the whole project. */
export function defaultTarget(project: Project): ExportTarget {
  const deck = project.decks[0];
  return deck ? { kind: "deck", id: deck.id } : { kind: "project" };
}
