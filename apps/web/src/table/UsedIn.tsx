import { ExternalLink, Layers } from "lucide-react";
import { useNavigate } from "react-router";
import type { Project, Table } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useTabs } from "../workbench/tabsStore";

/** "Used in: Spells ↗": the decks drawn from this table, each opening its tab. */
export function UsedIn({ project, table }: { project: Project; table: Table }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const decks = project.decks.filter((d) => d.table === table.id);
  if (decks.length === 0) return null;
  const open = (id: string) => {
    useTabs.getState().open(`d/${id}`, false);
    void navigate(`/p/${project.id}/d/${id}`);
  };
  return (
    <span className="tg-used" title={t("table.usedIn")}>
      <Icon of={Layers} size={14} />
      {decks.map((d) => (
        <a
          key={d.id}
          href={`/p/${project.id}/d/${d.id}`}
          onClick={(e) => {
            e.preventDefault();
            open(d.id);
          }}
        >
          {d.name}
          <Icon of={ExternalLink} size={12} />
        </a>
      ))}
    </span>
  );
}
