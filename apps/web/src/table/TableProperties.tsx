import type { Project, Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { InfoRow, ResourceProperties } from "../workbench/properties/ResourceProperties";

/** The properties panel of a table tab: name, size, translated columns, decks using it. */
export function TableProperties({ project, table }: { project: Project; table: Table }) {
  const { t } = useI18n();
  const translatable = table.columns.filter((c) => c.translatable).length;
  return (
    <ResourceProperties
      project={project}
      resource={{ kind: "table", id: table.id }}
      name={table.name}
      title={t("properties.table")}
    >
      <InfoRow label={t("properties.rows")}>{table.rows.length}</InfoRow>
      <InfoRow label={t("properties.columns")}>{table.columns.length}</InfoRow>
      <InfoRow label={t("properties.translatable")}>{translatable}</InfoRow>
    </ResourceProperties>
  );
}
