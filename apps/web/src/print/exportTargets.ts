import type { Project, Template } from "@ttb/core";
import type { ExportTarget } from "@ttb/export";

/** A target as a select value: "project", "deck:<id>" or "template:<id>". */
export function targetValue(target: ExportTarget): string {
  return target.kind === "project" ? "project" : `${target.kind}:${target.id}`;
}

/** The target a select value names; the whole project when it names nothing that exists. */
export function parseTarget(project: Project, value: string | null): ExportTarget {
  const [kind, id = ""] = (value ?? "").split(":");
  if (kind === "deck" && project.decks.some((d) => d.id === id)) return { kind, id };
  if (kind === "template" && project.templates.some((c) => c.id === id)) return { kind, id };
  return { kind: "project" };
}

/** One choice of what to print, with the template that pictures it. */
export interface TargetOption {
  value: string;
  label: string;
  group: ExportTarget["kind"];
  template?: Template;
}

/** Decks, then templates (not variants), then the whole project. */
export function targetOptions(project: Project, wholeProject: string): TargetOption[] {
  const byId = new Map(project.templates.map((c) => [c.id, c]));
  const deckOptions = project.decks.map((d): TargetOption => {
    const template = byId.get(d.template);
    const option = { value: targetValue({ kind: "deck", id: d.id }), label: d.name };
    return { ...option, group: "deck", ...(template && { template }) };
  });
  const templateOptions = project.templates
    .filter((c) => !c.extends)
    .map((c): TargetOption => {
      const value = targetValue({ kind: "template", id: c.id });
      return { value, label: c.name, group: "template", template: c };
    });
  return [
    ...deckOptions,
    ...templateOptions,
    { value: "project", label: wholeProject, group: "project" },
  ];
}

/** First choice when none is made: the first deck, else the whole project. */
export function defaultTarget(project: Project): ExportTarget {
  const deck = project.decks[0];
  return deck ? { kind: "deck", id: deck.id } : { kind: "project" };
}
