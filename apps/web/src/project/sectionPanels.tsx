import type { PrintProfile, Project } from "@ttb/core";
import type { I18n } from "../i18n/context";
import { useI18n } from "../i18n/useI18n";
import { formatSizeMm } from "../editor/units";
import { paperName } from "../print/paper";
import { RESOURCE_ICONS } from "../workbench/treeIcons";
import { OverviewCard, OverviewSection } from "./panels";
import { useAddResources } from "./useAddResources";

/** The Data section of the overview: tables with their size. */
export function TablesPanel({ project }: { project: Project }) {
  const { t } = useI18n();
  const { addCsvTable } = useAddResources(project.id);
  return (
    <OverviewSection
      title={t("tree.section.data")}
      addLabel={t("project.addTable")}
      onAdd={addCsvTable}
      empty={t("project.noTables")}
    >
      {project.tables.map((table) => (
        <OverviewCard
          key={table.id}
          project={project}
          icon={RESOURCE_ICONS.table}
          href={`/p/${project.id}/t/${table.id}`}
          name={table.name}
          meta={t("project.tableMeta", {
            rows: table.rows.length,
            columns: table.columns.length,
          })}
        />
      ))}
    </OverviewSection>
  );
}

/** "A4 · книжная" or "200 × 300 мм · альбомная". */
function profileMeta(profile: PrintProfile, t: I18n["t"]): string {
  const name = paperName(profile.paper);
  const paper =
    name === "custom"
      ? formatSizeMm(profile.paper.width, profile.paper.height, t)
      : t(`print.paper.${name}`);
  return `${paper} · ${t(`print.${profile.orientation}`).toLocaleLowerCase()}`;
}

/** The Print section of the overview: print profiles with their paper. */
export function PrintProfilesPanel({ project }: { project: Project }) {
  const { t } = useI18n();
  const { addPrintProfile } = useAddResources(project.id);
  return (
    <OverviewSection
      title={t("tree.section.print")}
      addLabel={t("tree.addPrintProfile")}
      onAdd={addPrintProfile}
      empty={t("project.noPrintProfiles")}
    >
      {project.printProfiles.map((profile) => (
        <OverviewCard
          key={profile.id}
          project={project}
          icon={RESOURCE_ICONS.printProfile}
          href={`/p/${project.id}/p/${profile.id}`}
          name={profile.name}
          meta={profileMeta(profile, t)}
        />
      ))}
    </OverviewSection>
  );
}
