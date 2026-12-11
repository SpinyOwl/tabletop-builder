import { useMemo } from "react";
import { useI18n } from "../i18n/useI18n";
import { StructureList } from "../workbench/structure/StructureList";
import { markupOutline, stylesheetOutline } from "./codeOutline";
import type { SourceRange } from "./codeMarkers";

/** A code tab's structure: the markup's elements or the stylesheet's rules. */
export function CodeStructure({
  source,
  markup,
  onReveal,
}: {
  source: string;
  markup: boolean;
  onReveal(range: SourceRange): void;
}) {
  const { t } = useI18n();
  const entries = useMemo(
    () => (markup ? markupOutline(source) : stylesheetOutline(source)),
    [markup, source],
  );
  return (
    <StructureList
      title={t(markup ? "structure.elements" : "structure.rules")}
      empty={t(markup ? "structure.noElements" : "structure.noRules")}
      items={entries.map((e) => ({
        key: String(e.start),
        label: e.label,
        depth: e.depth,
        onPick: () => onReveal({ start: e.start, end: e.end }),
      }))}
    />
  );
}
