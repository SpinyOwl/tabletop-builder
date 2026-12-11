import { stylesheetUsers, type ResourceRef } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { InfoRow, ResourceProperties } from "../workbench/properties/ResourceProperties";
import { UsageLinks } from "../workbench/properties/UsageLinks";
import type { CodeViewProps } from "./CodePage";

/** The properties panel of a markup or stylesheet tab; a markup also lists the styles it links. */
export function CodeProperties({ kind, item, project }: CodeViewProps) {
  const { t } = useI18n();
  const linked: ResourceRef[] = project.stylesheets
    .filter((s) => stylesheetUsers(project, s.id).some((u) => u.id === item.id))
    .map((s) => ({ kind: "stylesheet", id: s.id }));
  return (
    <ResourceProperties
      project={project}
      resource={{ kind, id: item.id }}
      name={item.name}
      title={t(kind === "markup" ? "properties.markup" : "properties.stylesheet")}
    >
      {kind === "markup" && (
        <InfoRow label={t("properties.stylesheets")}>
          {linked.length ? <UsageLinks project={project} refs={linked} /> : t("properties.unused")}
        </InfoRow>
      )}
    </ResourceProperties>
  );
}
