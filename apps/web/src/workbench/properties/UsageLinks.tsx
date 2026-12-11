import { ExternalLink } from "lucide-react";
import { useNavigate } from "react-router";
import type { Project, ResourceRef } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { Icon } from "../../ui/Icon";
import { editorPath, tabTitle } from "../tabs";
import { useTabs } from "../tabsStore";

/** Links to the resources in `refs`, each opening its own tab. */
export function UsageLinks({ project, refs }: { project: Project; refs: readonly ResourceRef[] }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const links = refs.flatMap((ref) => {
    const path = editorPath(ref);
    const name = path !== undefined && tabTitle(project, path, t);
    return path !== undefined && name ? [{ path, name }] : [];
  });
  const open = (path: string) => {
    useTabs.getState().open(path, false);
    void navigate(`/p/${project.id}/${path}`);
  };
  return links.map(({ path, name }) => (
    <a
      key={path}
      className="usage-link"
      href={`/p/${project.id}/${path}`}
      onClick={(e) => {
        e.preventDefault();
        open(path);
      }}
    >
      {name}
      <Icon of={ExternalLink} size={12} />
    </a>
  ));
}
