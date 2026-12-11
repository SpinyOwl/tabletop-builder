import type { Project } from "@ttb/core";
import { Section } from "../../editor/fields";
import { useI18n } from "../../i18n/useI18n";
import { languageName } from "../../i18n/languageName";
import { Slot } from "../slots";
import { InfoRow } from "./ResourceProperties";

/** The properties panel on project-wide tabs (overview, variables, icons…): the project itself; its name is edited in the overview header. */
export function ProjectProperties({ project }: { project: Project }) {
  const { t, locale } = useI18n();
  const counts: [string, number][] = [
    [t("tree.decks"), project.decks.length],
    [t("tree.components"), project.components.length],
    [t("tree.tables"), project.tables.length],
  ];
  return (
    <Slot name="properties">
      <div className="inspector">
        <Section title={t("properties.project")}>
          <InfoRow label={t("common.name")}>{project.name}</InfoRow>
          <InfoRow label={t("properties.languages")}>
            {project.locales.map((code) => languageName(code, locale)).join(", ")}
          </InfoRow>
          {counts.map(([label, count]) => (
            <InfoRow key={label} label={label}>
              {count}
            </InfoRow>
          ))}
        </Section>
      </div>
    </Slot>
  );
}
