import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import { buildResourceTree, type Project, type ResourceRef, type TreeNode } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { RESOURCE_TABS, resourceTabAt, resourceTabPath } from "../resources/resourceTabs";
import { Tree } from "../ui/Tree";
import { useTabs } from "./tabsStore";
import { useStoredSet } from "./useStoredSet";

const OPEN_BY_DEFAULT = ["category:decks", "category:components"];

/** Tab path of the editor for a resource, for the kinds that have one. */
function pathOf(ref: ResourceRef): string | undefined {
  if (ref.kind === "component") return `c/${ref.id}`;
  return resourceTabPath(ref.kind);
}

/** Tab path of a category edited as a whole on a resource tab. */
function categoryTabPath(category: string | undefined): string | undefined {
  const tab = RESOURCE_TABS.find((name) => name === category);
  return tab && `resources/${tab}`;
}

/** Tree key of what the work area shows: a component, or a resource tab's category. */
function activeKeyOf(pathname: string): string | undefined {
  const path = pathname.replace(/^\/p\/[^/]+\/?/, "");
  const id = /^c\/([^/]+)/.exec(path)?.[1];
  if (id) return `component:${id}`;
  const tab = resourceTabAt(path);
  return tab && `category:${tab}`;
}

/** The project's resources by category; a click opens the resource's editor. */
export function ResourceTree({ project }: { project: Project }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const nodes = useMemo(() => buildResourceTree(project), [project]);
  const [expanded, setExpanded] = useStoredSet(`tree.${project.id}`, OPEN_BY_DEFAULT);

  const open = (node: TreeNode, pin = false) => {
    const path = node.ref ? pathOf(node.ref) : categoryTabPath(node.category);
    if (path === undefined) {
      if (node.children.length > 0) setExpanded(node.key, !expanded.has(node.key));
      return;
    }
    useTabs.getState().open(path, pin);
    void navigate(`/p/${project.id}/${path}`);
  };

  return (
    <Tree
      label={t("workbench.explorer")}
      nodes={nodes}
      expanded={expanded}
      onToggle={setExpanded}
      activeKey={activeKeyOf(pathname)}
      onOpen={(node) => open(node)}
      onPin={(node) => open(node, true)}
      renderRow={(node) => <ResourceRow node={node} />}
    />
  );
}

function ResourceRow({ node }: { node: TreeNode }) {
  const { t } = useI18n();
  if (!node.category) return <span className="tree-label">{node.label}</span>;
  const count = node.children.length;
  return (
    <>
      <span className={count ? "tree-label" : "tree-label muted"}>
        {t(`tree.${node.category}`)}
      </span>
      <span className="tree-count mono muted">{count || ""}</span>
    </>
  );
}
