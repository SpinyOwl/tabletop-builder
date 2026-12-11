import { Layers } from "lucide-react";
import { findUsages, type Project, type Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { UsageLinks } from "../workbench/properties/UsageLinks";

/** "Used in: Spells ↗": the decks drawn from this table, each opening its tab. */
export function UsedIn({ project, table }: { project: Project; table: Table }) {
  const { t } = useI18n();
  const decks = findUsages(project, { kind: "table", id: table.id });
  if (decks.length === 0) return null;
  return (
    <span className="tg-used" title={t("table.usedIn")}>
      <Icon of={Layers} size={14} />
      <UsageLinks project={project} refs={decks} />
    </span>
  );
}
